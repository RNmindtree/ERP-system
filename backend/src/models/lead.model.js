import mongoose, {Schema} from "mongoose";
import { LEAD_STAGES } from "../config/constants.js";

const leadSchema = new Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true,
        maxLength: 100,
    },
    phone: {
        type: String,
        required: [true, "Phone number is required"],
        trim: true,
        match: [/^\+?[0-9\s\-()]{7,20}$/, "Please enter a valid phone number"],
    },
    // optional for a lead; asked for when the lead is converted (a customer needs one)
    email: {
        type: String,
        lowercase: true,
        trim: true,
        default: "",
        match: [/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"],
    },
    // expected deal value in rupees; the board shows the total per stage
    value: {
        type: Number,
        default: 0,
        min: [0, "Value cannot be negative"],
        max: [100000000, "Value is too large"],
        set: (v) => Math.round(v * 100) / 100,
    },
    stage: {
        type: String,
        default: "NEW",
        enum: {
            values: LEAD_STAGES,
            message: "Please choose a valid stage",
        },
    },
    note: {
        type: String,
        trim: true,
        default: "",
        maxLength: 1000,
    },
    // set when the lead is converted; converted leads leave the board
    convertedTo: {
        type: Schema.Types.ObjectId,
        ref: "Customer",
        default: null,
        index: true,
    },
    convertedAt: Date,
    // the logged-in user who added this lead
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
},{
timestamps: true}
)

export const Lead = mongoose.model("Lead", leadSchema);
