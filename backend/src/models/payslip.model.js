import mongoose, { Schema } from "mongoose";

// money in rupees, kept to 2 decimal places, never negative
const money = {
    type: Number,
    default: 0,
    min: [0, "Amounts cannot be negative"],
    max: [100000000, "Amount is too large"],
    set: (v) => Math.round(v * 100) / 100,
};

const payslipSchema = new Schema({
    // the employee (a user of this app) and the month, "2026-12"
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    month: {
        type: String,
        required: true,
        match: [/^\d{4}-(0[1-9]|1[0-2])$/, "Month must look like 2026-12"],
    },

    // employee details printed on the payslip (copied to the next month when it is set up)
    employeeCode: { type: String, trim: true, default: "", maxLength: 40 },
    designation: { type: String, trim: true, default: "", maxLength: 80 },
    department: { type: String, trim: true, default: "", maxLength: 80 },
    pan: { type: String, trim: true, uppercase: true, default: "", maxLength: 10 },
    bankAccount: { type: String, trim: true, default: "", maxLength: 30 },

    // days: paid days = working days - loss of pay (LOP) days
    workingDays: { type: Number, required: true, min: [1, "Working days must be at least 1"], max: [31, "Working days cannot be more than 31"] },
    lopDays: { type: Number, default: 0, min: [0, "LOP days cannot be negative"], max: [31, "LOP days cannot be more than 31"] },

    // full monthly rates; basic, HRA and allowances are reduced for LOP days, bonus is not
    basic: money,
    hra: money,
    allowances: money,
    bonus: money,

    // deductions
    pf: money,
    esi: money,
    professionalTax: money,
    tds: money,
    otherDeductions: money,

    note: { type: String, trim: true, default: "", maxLength: 500 },

    // when the payslip was last emailed, and to which address
    sentAt: { type: Date, default: null },
    sentTo: { type: String, default: "" },

    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

// one payslip per employee per month
payslipSchema.index({ user: 1, month: 1 }, { unique: true });
payslipSchema.index({ month: 1 });

export const Payslip = mongoose.model("Payslip", payslipSchema);
