import mongoose, {Schema} from "mongoose";

// A direct message from one user to another
const messageSchema = new Schema({
    from: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    to: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    text: {
        type: String,
        required: [true, "Message cannot be empty"],
        trim: true,
        maxLength: [2000, "Message is too long (max 2000 characters)"],
    },
    // set when the receiver opens the conversation
    readAt: {
        type: Date,
        default: null,
    },
},{
timestamps: true}
)

// loading a conversation, and counting unread messages
messageSchema.index({ from: 1, to: 1, createdAt: -1 });
messageSchema.index({ to: 1, readAt: 1 });

export const Message = mongoose.model("Message", messageSchema);
