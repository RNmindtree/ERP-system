import mongoose, {Schema} from "mongoose";

const paymentSchema = new Schema({
    // the customer who paid
    customer: {
        type: Schema.Types.ObjectId,
        ref: "Customer",
        required: [true, "Customer is required"],
        index: true,
    },
    date: {
        type: Date,
        required: [true, "Date is required"],
    },
    // amount in rupees, kept to 2 decimal places
    amount: {
        type: Number,
        required: [true, "Amount is required"],
        min: [0.01, "Amount must be more than 0"],
        max: [100000000, "Amount is too large"],
        set: (v) => Math.round(v * 100) / 100,
    },
    note: {
        type: String,
        trim: true,
        default: "",
        maxLength: 1000,
    },
    // optional file (receipt, invoice…). The file itself is in backend/uploads/<storedName>
    attachment: {
        storedName: String,
        originalName: String,
        mimeType: String,
        size: Number,
    },
    // the logged-in user who added this payment
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
},{
timestamps: true}
)

export const Payment = mongoose.model("Payment", paymentSchema);
