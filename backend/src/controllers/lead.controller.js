import mongoose from "mongoose";
import { Lead } from "../models/lead.model.js";
import { Customer } from "../models/customer.model.js";
import { CUSTOMER_SERVICES } from "../config/constants.js";

const validationMessage = (error) =>
    Object.values(error.errors)
        .map((e) => (e.name === "CastError" ? `${e.path[0].toUpperCase()}${e.path.slice(1)} must be a number` : e.message))
        .join(", ");

const createLead = async (req, res) => {
    try {
        const { name, phone, email, value, stage, note } = req.body;

        if (!name || !phone) {
            return res.status(400).json({ success: false, message: "Name and phone are required" });
        }

        const lead = await Lead.create({
            name,
            phone,
            email,
            value: value === "" || value === undefined ? 0 : value,
            stage,
            note,
            createdBy: req.userId,
        });

        res.status(201).json({ success: true, message: "Lead created successfully", lead });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            const message = error.name === "ValidationError" ? validationMessage(error) : "Invalid value";
            return res.status(400).json({ success: false, message });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// Open leads only (converted ones are on the customer side now), plus how many were converted
const getLeads = async (req, res) => {
    try {
        const [leads, convertedCount] = await Promise.all([
            Lead.find({ convertedTo: null }).populate("createdBy", "username").sort({ createdAt: -1 }),
            Lead.countDocuments({ convertedTo: { $ne: null } }),
        ]);

        res.status(200).json({ success: true, count: leads.length, convertedCount, leads });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Only these fields can be changed (dragging a card changes "stage")
const EDITABLE_FIELDS = ["name", "phone", "email", "value", "stage", "note"];

const updateLead = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "Lead not found" });
        }

        const updates = {};
        for (const field of EDITABLE_FIELDS) {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        }
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: "At least one field is required for update" });
        }

        const lead = await Lead.findOneAndUpdate({ _id: req.params.id, convertedTo: null }, updates, {
            new: true,
            runValidators: true,
        }).populate("createdBy", "username");

        if (!lead) {
            return res.status(404).json({ success: false, message: "Lead not found (or already converted)" });
        }

        res.status(200).json({ success: true, message: "Lead updated successfully", lead });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            const message = error.name === "ValidationError" ? validationMessage(error) : "Invalid value";
            return res.status(400).json({ success: false, message });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// Turn a lead into a customer under the chosen service. The lead keeps a link to the new customer.
const convertLead = async (req, res) => {
    try {
        const { service } = req.body;

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "Lead not found" });
        }
        if (!CUSTOMER_SERVICES.includes(service)) {
            return res.status(400).json({ success: false, message: "Please choose a service to add the customer to" });
        }

        const lead = await Lead.findById(req.params.id);
        if (!lead) {
            return res.status(404).json({ success: false, message: "Lead not found" });
        }
        if (lead.convertedTo) {
            return res.status(409).json({ success: false, message: "This lead has already been converted" });
        }

        // the email can be filled in at conversion time if the lead didn't have one
        const email = String(req.body.email ?? "").trim() || lead.email;
        if (!email) {
            return res.status(400).json({ success: false, message: "An email is needed to create the customer" });
        }

        const customer = await Customer.create({
            name: lead.name,
            phone: lead.phone,
            email,
            service,
            note: lead.note,
            createdBy: req.userId,
        });

        // mark it converted only if nobody else converted it in the meantime
        const marked = await Lead.findOneAndUpdate(
            { _id: lead._id, convertedTo: null },
            { convertedTo: customer._id, convertedAt: new Date(), email },
            { new: true }
        );
        if (!marked) {
            await Customer.deleteOne({ _id: customer._id });
            return res.status(409).json({ success: false, message: "This lead has already been converted" });
        }

        res.status(201).json({ success: true, message: "Lead converted to customer", customer, lead: marked });
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({ success: false, message: validationMessage(error) });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

export { createLead, getLeads, updateLead, convertLead };
