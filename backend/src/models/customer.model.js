import mongoose, {Schema} from "mongoose";
import { CUSTOMER_SERVICES } from "../config/constants.js";

const customerSchema = new Schema({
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
    email: {
        type: String,
        required: [true, "Email is required"],
        lowercase: true,
        trim: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"],
    },
    service: {
        type: String,
        required: [true, "Please choose a service"],
        enum: {
            values: CUSTOMER_SERVICES,
            message: "Please choose a valid service",
        },
    },
    note: {
        type: String,
        trim: true,
        default: "",
        maxLength: 1000,
    },
    // the logged-in user who added this customer
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
},{
timestamps: true}
)

export const Customer = mongoose.model("Customer", customerSchema);
