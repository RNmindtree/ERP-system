import mongoose from "mongoose";
import { Payslip } from "../models/payslip.model.js";
import { User } from "../models/user.model.js";
import {
    DEDUCTION_FIELDS, DETAIL_FIELDS, EARNING_FIELDS,
    computePayslip, daysInMonth, formatMoney, isMonth, monthLabel,
} from "../config/payroll.js";
import { COMPANY_NAME, payslipPdf } from "../config/payslipPdf.js";
import { mailConfigured, sendMail } from "../config/mailer.js";

const AMOUNT_FIELDS = [...EARNING_FIELDS, ...DEDUCTION_FIELDS].map((f) => f.key);

const escapeHtml = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const validationMessage = (error) =>
    error.errors
        ? Object.values(error.errors).map((e) => (e.name === "CastError" ? `${e.path} must be a number` : e.message)).join(", ")
        : `Invalid ${error.path}`;

// payslip as sent to the frontend: stored values plus the calculated totals
const withTotals = (p) => {
    const plain = p.toObject ? p.toObject() : p;
    const { gross, totalDeductions, net, paidDays } = computePayslip(plain);
    return { ...plain, gross, totalDeductions, net, paidDays };
};

// GET /payroll?month=2026-12
// Every user with their payslip for the month. A user without one gets a draft copied from
// their latest earlier payslip (bonus, LOP and note reset), so a new month is quick to set up.
const getPayroll = async (req, res) => {
    try {
        const { month } = req.query;
        if (!isMonth(month)) {
            return res.status(400).json({ success: false, message: "Month must look like 2026-12" });
        }

        const [users, payslips] = await Promise.all([
            User.find({}, "username email").sort({ username: 1 }).lean(),
            Payslip.find({ month }).lean(),
        ]);
        const byUser = new Map(payslips.map((p) => [String(p.user), p]));

        const rows = await Promise.all(users.map(async (user) => {
            const payslip = byUser.get(String(user._id));
            if (payslip) return { user, payslip: withTotals(payslip), draft: null };

            const previous = await Payslip.findOne({ user: user._id, month: { $lt: month } }).sort({ month: -1 }).lean();
            if (!previous) return { user, payslip: null, draft: null };

            const draft = { workingDays: daysInMonth(month), lopDays: 0, bonus: 0, note: "" };
            for (const key of [...DETAIL_FIELDS, ...AMOUNT_FIELDS]) if (!(key in draft)) draft[key] = previous[key];
            return { user, payslip: null, draft: { ...withTotals(draft), fromMonth: previous.month } };
        }));

        const saved = rows.filter((r) => r.payslip).map((r) => r.payslip);
        const totals = {
            count: saved.length,
            sent: saved.filter((p) => p.sentAt).length,
            gross: Math.round(saved.reduce((s, p) => s + p.gross, 0) * 100) / 100,
            deductions: Math.round(saved.reduce((s, p) => s + p.totalDeductions, 0) * 100) / 100,
            net: Math.round(saved.reduce((s, p) => s + p.net, 0) * 100) / 100,
        };

        res.status(200).json({ success: true, month, defaultWorkingDays: daysInMonth(month), emailReady: mailConfigured(), rows, totals });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUT /payroll/:userId/:month  (create or update that month's payslip)
const savePayslip = async (req, res) => {
    try {
        const { userId, month } = req.params;
        if (!isMonth(month)) {
            return res.status(400).json({ success: false, message: "Month must look like 2026-12" });
        }
        if (!mongoose.isValidObjectId(userId) || !(await User.exists({ _id: userId }))) {
            return res.status(404).json({ success: false, message: "Employee not found" });
        }

        const update = { updatedBy: req.userId, note: req.body.note ?? "" };
        for (const key of DETAIL_FIELDS) update[key] = req.body[key] ?? "";
        for (const key of [...AMOUNT_FIELDS, "workingDays", "lopDays"]) {
            const v = req.body[key];
            update[key] = v === "" || v === undefined || v === null ? 0 : Number(v);
        }
        if (update.lopDays > update.workingDays) {
            return res.status(400).json({ success: false, message: "LOP days cannot be more than working days" });
        }
        const { net } = computePayslip(update);
        if (net < 0) {
            return res.status(400).json({ success: false, message: "Deductions are more than the earnings (net pay would be negative)" });
        }

        const payslip = await Payslip.findOneAndUpdate(
            { user: userId, month },
            { $set: update }, // user and month come from the filter on insert
            { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
        );
        res.status(200).json({ success: true, message: "Payslip saved", payslip: withTotals(payslip) });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ success: false, message: validationMessage(error) });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /payroll/pdf/:id  (the payslip as a PDF)
const getPayslipPdf = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "Payslip not found" });
        }
        const payslip = await Payslip.findById(req.params.id).populate("user", "username email");
        if (!payslip || !payslip.user) {
            return res.status(404).json({ success: false, message: "Payslip not found" });
        }
        const pdf = await payslipPdf(payslip, payslip.user);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `inline; filename="payslip-${payslip.user.username}-${payslip.month}.pdf"`);
        res.send(pdf);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

function payslipEmail(payslip, user) {
    const { net } = computePayslip(payslip);
    const period = monthLabel(payslip.month);
    return `
<div style="font-family:Arial,Helvetica,sans-serif;color:#1a2633;max-width:560px">
  <div style="background:#0d2440;color:#fff;padding:18px 22px;border-radius:8px 8px 0 0">
    <strong style="font-size:18px">${COMPANY_NAME}</strong><br>
    <span style="color:#f1cb7a">Payslip for ${period}</span>
  </div>
  <div style="border:1px solid #dbe4ef;border-top:0;padding:22px;border-radius:0 0 8px 8px">
    <p>Dear ${escapeHtml(user.username)},</p>
    <p>Your payslip for <strong>${period}</strong> is attached to this email as a PDF.</p>
    <p style="font-size:16px">Net pay: <strong>Rs. ${formatMoney(net)}</strong></p>
    <p style="color:#5a6a76;font-size:13px">If anything looks wrong, please reply to this email or contact the office.</p>
    <p>Regards,<br>${COMPANY_NAME}</p>
  </div>
</div>`;
}

// POST /payroll/send  { month, userIds? }
// Emails every saved payslip of the month (or only the given users') as a PDF attachment.
const sendPayslips = async (req, res) => {
    try {
        const { month, userIds } = req.body;
        if (!isMonth(month)) {
            return res.status(400).json({ success: false, message: "Month must look like 2026-12" });
        }
        if (!mailConfigured()) {
            return res.status(503).json({
                success: false,
                message: "Email is not set up yet: add BREVO_API_KEY and MAIL_FROM_EMAIL to the backend settings",
            });
        }

        const filter = { month };
        if (Array.isArray(userIds)) filter.user = { $in: userIds.filter((id) => mongoose.isValidObjectId(id)) };
        const payslips = await Payslip.find(filter).populate("user", "username email");
        if (payslips.length === 0) {
            return res.status(400).json({ success: false, message: `No payslips are saved for ${monthLabel(month)} yet` });
        }

        // one at a time, so a few failures don't stop the rest
        const results = [];
        for (const payslip of payslips) {
            const user = payslip.user;
            if (!user?.email) {
                results.push({ userId: String(payslip.user?._id ?? ""), username: user?.username ?? "?", ok: false, error: "No email address" });
                continue;
            }
            try {
                const pdf = await payslipPdf(payslip, user);
                await sendMail({
                    to: user.email,
                    toName: user.username,
                    subject: `Your payslip for ${monthLabel(month)} - ${COMPANY_NAME}`,
                    html: payslipEmail(payslip, user),
                    attachments: [{ name: `Payslip-${month}.pdf`, content: pdf }],
                });
                payslip.sentAt = new Date();
                payslip.sentTo = user.email;
                await payslip.save();
                results.push({ userId: String(user._id), username: user.username, email: user.email, ok: true });
            } catch (error) {
                results.push({ userId: String(user._id), username: user.username, email: user.email, ok: false, error: error.message });
            }
        }

        const sent = results.filter((r) => r.ok).length;
        res.status(200).json({
            success: true,
            message: `${sent} of ${results.length} payslips sent`,
            sent,
            failed: results.length - sent,
            results,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export { getPayroll, savePayslip, getPayslipPdf, sendPayslips };
