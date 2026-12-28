import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { Payment } from "../models/payment.model.js";
import { Customer } from "../models/customer.model.js";
import { UPLOAD_DIR } from "../middlewares/upload.middleware.js";

// remove an uploaded file when the payment could not be saved
const removeUpload = (file) => {
    if (file) fs.unlink(file.path, () => {});
};

const createPayment = async (req, res) => {
    try {
        const { customer, date, amount, note } = req.body;

        if (!customer || !date || !amount) {
            removeUpload(req.file);
            return res.status(400).json({ success: false, message: "Customer, date and amount are required" });
        }

        if (!mongoose.isValidObjectId(customer) || !(await Customer.exists({ _id: customer }))) {
            removeUpload(req.file);
            return res.status(400).json({ success: false, message: "Customer not found" });
        }

        const payment = await Payment.create({
            customer,
            date,
            amount: Number(amount),
            note,
            attachment: req.file
                ? {
                    storedName: req.file.filename,
                    originalName: req.file.originalname,
                    mimeType: req.file.mimetype,
                    size: req.file.size,
                }
                : undefined,
            createdBy: req.userId,
        });

        res.status(201).json({ success: true, message: "Payment created successfully", payment });
    } catch (error) {
        removeUpload(req.file);
        if (error.name === "ValidationError" || error.name === "CastError") {
            const message = error.errors
                ? Object.values(error.errors).map((e) => (e.name === "CastError" ? `Invalid ${e.path}` : e.message)).join(", ")
                : `Invalid ${error.path}`;
            return res.status(400).json({ success: false, message });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// Payments a user may see: an admin sees all of them, everyone else only the ones they added
export const visiblePayments = (req) => (req.isAdmin ? {} : { createdBy: new mongoose.Types.ObjectId(req.userId) });

// All payments, or only one customer's with ?customer=<id> (only your own unless you are an admin)
const getPayments = async (req, res) => {
    try {
        const filter = visiblePayments(req);
        if (req.query.customer) {
            if (!mongoose.isValidObjectId(req.query.customer)) {
                return res.status(400).json({ success: false, message: "Invalid customer" });
            }
            filter.customer = new mongoose.Types.ObjectId(req.query.customer);
        }

        const payments = await Payment.find(filter)
            .populate("customer", "name service")
            .populate("createdBy", "username")
            .sort({ date: -1, createdAt: -1 });

        res.status(200).json({ success: true, count: payments.length, payments });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Sends the payment's attached file (to an admin, or to the user who added the payment)
const getAttachment = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "Attachment not found" });
        }
        const payment = await Payment.findOne({ _id: req.params.id, ...visiblePayments(req) });
        const file = payment?.attachment?.storedName;
        if (!file) {
            return res.status(404).json({ success: false, message: "Attachment not found" });
        }

        const filePath = path.join(UPLOAD_DIR, path.basename(file));
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ success: false, message: "Attachment file is missing" });
        }

        res.setHeader("Content-Type", payment.attachment.mimeType);
        // "inline" lets the browser show PDFs and images in a tab instead of downloading them
        res.setHeader(
            "Content-Disposition",
            `inline; filename*=UTF-8''${encodeURIComponent(payment.attachment.originalName)}`
        );
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.sendFile(filePath);
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(404).json({ success: false, message: "Attachment not found" });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

export { createPayment, getPayments, getAttachment };
