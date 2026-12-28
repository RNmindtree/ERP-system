import mongoose from "mongoose";
import { Customer } from "../models/customer.model.js";
import { Payment } from "../models/payment.model.js";
import { Lead } from "../models/lead.model.js";
import { Activity } from "../models/activity.model.js";
import { visiblePayments } from "./payment.controller.js";

const createCustomer = async (req, res) => {
    try {
        const { name, phone, email, service, note } = req.body;

        if (!name || !phone || !email || !service) {
            return res.status(400).json({ success: false, message: "Name, phone, email and service are required" });
        }

        const customer = await Customer.create({
            name,
            phone,
            email,
            service,
            note,
            createdBy: req.userId,
        });

        res.status(201).json({ success: true, message: "Customer created successfully", customer });
    } catch (error) {
        if (error.name === "ValidationError") {
            const message = Object.values(error.errors).map((e) => e.message).join(", ");
            return res.status(400).json({ success: false, message });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// total paid and number of payments for the given customers: { "<customerId>": { totalPaid, paymentCount } }
// "visible" limits which payments count (a non-admin only counts the payments they added)
const paymentTotals = async (customerIds, visible = {}) => {
    const rows = await Payment.aggregate([
        { $match: { customer: { $in: customerIds }, ...visible } },
        { $group: { _id: "$customer", totalPaid: { $sum: "$amount" }, paymentCount: { $sum: 1 } } },
    ]);
    return Object.fromEntries(rows.map((r) => [String(r._id), r]));
};

const withTotals = (customer, totals) => ({
    ...customer.toJSON(),
    totalPaid: Math.round((totals[String(customer._id)]?.totalPaid ?? 0) * 100) / 100,
    paymentCount: totals[String(customer._id)]?.paymentCount ?? 0,
});

const getCustomers = async (req, res) => {
    try {
        const customers = await Customer.find()
            .populate("createdBy", "username")
            .sort({ createdAt: -1 });
        const totals = await paymentTotals(customers.map((c) => c._id), visiblePayments(req));

        res.status(200).json({
            success: true,
            count: customers.length,
            customers: customers.map((c) => withTotals(c, totals)),
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// One customer with their payment totals (the payments themselves come from /payments/getPayments?customer=<id>)
const getCustomer = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "Customer not found" });
        }

        const customer = await Customer.findById(req.params.id).populate("createdBy", "username");
        if (!customer) {
            return res.status(404).json({ success: false, message: "Customer not found" });
        }

        const totals = await paymentTotals([customer._id], visiblePayments(req));
        res.status(200).json({ success: true, customer: withTotals(customer, totals) });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Only these fields can be changed (e.g. dragging a card on the kanban board changes "service")
const EDITABLE_FIELDS = ["name", "phone", "email", "service", "note"];

const updateCustomer = async (req, res) => {
    try {
        const updates = {};
        for (const field of EDITABLE_FIELDS) {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: "At least one field is required for update" });
        }

        const before = await Customer.findById(req.params.id).lean();
        if (!before) {
            return res.status(404).json({ success: false, message: "Customer not found" });
        }

        const customer = await Customer.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
            .populate("createdBy", "username");

        if (!customer) {
            return res.status(404).json({ success: false, message: "Customer not found" });
        }

        // remember what actually changed, for the customer's timeline
        const changes = EDITABLE_FIELDS
            .filter((field) => String(before[field] ?? "") !== String(customer[field] ?? ""))
            .map((field) => ({ field, from: String(before[field] ?? ""), to: String(customer[field] ?? "") }));
        if (changes.length > 0) {
            await Activity.create({ customer: customer._id, type: "updated", changes, user: req.userId });
        }

        res.status(200).json({ success: true, message: "Customer updated successfully", customer });
    } catch (error) {
        if (error.name === "ValidationError") {
            const message = Object.values(error.errors).map((e) => e.message).join(", ");
            return res.status(400).json({ success: false, message });
        }
        if (error.name === "CastError") {
            return res.status(404).json({ success: false, message: "Customer not found" });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// Dashboard numbers. Weeks start on Monday; dates use the server's time zone.
// An admin sees the whole company; anyone else sees only the customers and payments they added.
// "Last week/month" is counted up to the same point in time, so a half-finished
// week is compared with the first half of last week, not with all of it.
const getCustomerStats = async (req, res) => {
    try {
        const now = new Date();

        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const daysSinceMonday = (now.getDay() + 6) % 7; // Monday = 0 ... Sunday = 6
        const startOfWeek = new Date(startOfToday);
        startOfWeek.setDate(startOfWeek.getDate() - daysSinceMonday);
        const startOfLastWeek = new Date(startOfWeek);
        startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
        const sameTimeLastWeek = new Date(now);
        sameTimeLastWeek.setDate(sameTimeLastWeek.getDate() - 7);

        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        // same day and time last month; if last month is shorter (e.g. 31 March -> 28 Feb), stop at its end
        const daysInLastMonth = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
        const sameTimeLastMonth = new Date(startOfLastMonth);
        sameTimeLastMonth.setDate(Math.min(now.getDate(), daysInLastMonth));
        sameTimeLastMonth.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());

        const mine = req.isAdmin ? {} : { createdBy: new mongoose.Types.ObjectId(req.userId) };
        const between = (from, to) => ({ ...mine, createdAt: { $gte: from, $lt: to } });

        // Payment dates are calendar days saved as UTC midnight ("2026-12-22" -> 2026-12-22T00:00Z),
        // so the same local calendar days are turned into UTC-midnight boundaries for them.
        const day = (d, offsetDays = 0) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + offsetDays));
        const payDay = {
            tomorrow: day(startOfToday, 1),
            week: day(startOfWeek),
            lastWeek: day(startOfLastWeek),
            lastWeekSameDay: day(startOfToday, -6), // up to and including the same weekday last week
            month: day(startOfMonth),
            lastMonth: day(startOfLastMonth),
            lastMonthSameDay: day(sameTimeLastMonth, 1),
        };
        const collected = async (from, to) => {
            const [row] = await Payment.aggregate([
                { $match: { ...mine, date: { $gte: from, $lt: to } } },
                { $group: { _id: null, amount: { $sum: "$amount" }, count: { $sum: 1 } } },
            ]);
            return { amount: Math.round((row?.amount ?? 0) * 100) / 100, count: row?.count ?? 0 };
        };
        const epoch = new Date(0);
        const farFuture = new Date(Date.UTC(9999, 0, 1));

        const [total, today, thisWeek, lastWeek, thisMonth, lastMonth, byService, recent,
            paidThisWeek, paidLastWeek, paidThisMonth, paidLastMonth, paidTotal] = await Promise.all([
            Customer.countDocuments(mine),
            Customer.countDocuments({ ...mine, createdAt: { $gte: startOfToday } }),
            Customer.countDocuments({ ...mine, createdAt: { $gte: startOfWeek } }),
            Customer.countDocuments(between(startOfLastWeek, sameTimeLastWeek)),
            Customer.countDocuments({ ...mine, createdAt: { $gte: startOfMonth } }),
            Customer.countDocuments(between(startOfLastMonth, sameTimeLastMonth)),
            Customer.aggregate([
                { $match: { ...mine, createdAt: { $gte: startOfMonth } } },
                { $group: { _id: "$service", count: { $sum: 1 } } },
            ]),
            Customer.find({ ...mine, createdAt: { $gte: startOfWeek } })
                .populate("createdBy", "username")
                .sort({ createdAt: -1 })
                .limit(10),
            collected(payDay.week, payDay.tomorrow),
            collected(payDay.lastWeek, payDay.lastWeekSameDay),
            collected(payDay.month, payDay.tomorrow),
            collected(payDay.lastMonth, payDay.lastMonthSameDay),
            collected(epoch, farFuture),
        ]);

        const recentTotals = await paymentTotals(recent.map((c) => c._id), mine);

        res.status(200).json({
            success: true,
            stats: {
                // "all" for an admin (whole company), "mine" for everyone else
                scope: req.isAdmin ? "all" : "mine",
                total,
                today,
                thisWeek,
                lastWeek,
                thisMonth,
                lastMonth,
                // e.g. { CGFNS: 3, VISA: 1 } - services with no customers this month are left out
                byServiceThisMonth: Object.fromEntries(byService.map((s) => [s._id, s.count])),
                recentThisWeek: recent.map((c) => withTotals(c, recentTotals)),
                // money collected, by payment date: { amount, count }
                payments: {
                    thisWeek: paidThisWeek,
                    lastWeek: paidLastWeek,
                    thisMonth: paidThisMonth,
                    lastMonth: paidLastMonth,
                    total: paidTotal,
                },
                weekStart: startOfWeek,
                monthStart: startOfMonth,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Everything that happened to one customer, newest first:
// lead added / converted, customer created, edits, and payments.
const getCustomerTimeline = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "Customer not found" });
        }

        const customer = await Customer.findById(req.params.id).populate("createdBy", "username");
        if (!customer) {
            return res.status(404).json({ success: false, message: "Customer not found" });
        }

        const [lead, activities, payments] = await Promise.all([
            Lead.findOne({ convertedTo: customer._id }).populate("createdBy", "username"),
            Activity.find({ customer: customer._id }).populate("user", "username"),
            Payment.find({ customer: customer._id, ...visiblePayments(req) }).populate("createdBy", "username"),
        ]);

        const by = (user) => user?.username ?? null;
        const events = [];

        // The details it was created with: start from today's values and undo each logged edit, newest first
        const original = Object.fromEntries(EDITABLE_FIELDS.map((field) => [field, customer[field] ?? ""]));
        for (const a of activities.slice().sort((x, y) => y.createdAt - x.createdAt)) {
            for (const c of a.changes) original[c.field] = c.from;
        }

        if (lead) {
            events.push({
                type: "lead",
                at: lead.createdAt,
                by: by(lead.createdBy),
                details: { name: lead.name, phone: lead.phone, email: lead.email, stage: lead.stage, value: lead.value, note: lead.note },
            });
            events.push({
                type: "converted",
                at: lead.convertedAt,
                by: by(customer.createdBy),
                details: { ...original },
            });
        } else {
            events.push({ type: "created", at: customer.createdAt, by: by(customer.createdBy), details: { ...original } });
        }

        for (const a of activities) {
            events.push({ type: a.type, at: a.createdAt, by: by(a.user), changes: a.changes });
        }

        for (const p of payments) {
            events.push({
                type: "payment",
                at: p.createdAt, // when it was entered
                by: by(p.createdBy),
                payment: {
                    _id: p._id,
                    amount: p.amount,
                    date: p.date,
                    note: p.note,
                    attachment: p.attachment?.storedName
                        ? { name: p.attachment.originalName, size: p.attachment.size }
                        : null,
                },
            });
        }

        events.sort((a, b) => new Date(b.at) - new Date(a.at));
        res.status(200).json({ success: true, events });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export { createCustomer, getCustomers, getCustomer, updateCustomer, getCustomerStats, getCustomerTimeline };
