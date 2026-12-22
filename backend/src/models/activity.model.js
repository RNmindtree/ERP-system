import mongoose, {Schema} from "mongoose";

// A change made to a customer, for the timeline on the customer page.
// (Creation, payments and lead conversion are read from their own records, so only edits are stored here.)
const activitySchema = new Schema({
    customer: {
        type: Schema.Types.ObjectId,
        ref: "Customer",
        required: true,
        index: true,
    },
    type: {
        type: String,
        required: true,
        enum: ["updated"],
    },
    // what changed, e.g. [{ field: "service", from: "IQN", to: "VISA" }]
    changes: [{
        _id: false,
        field: String,
        from: String,
        to: String,
    }],
    // the logged-in user who made the change
    user: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
},{
timestamps: true}
)

export const Activity = mongoose.model("Activity", activitySchema);
