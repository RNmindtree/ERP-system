import mongoose, {Schema} from "mongoose";
import bcrypt from "bcrypt";

export const ROLES = ["admin", "user"];

const userSchema = new Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim:true,
        minLength: 3,
        maxlenth: 20,
},
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim:true,
    },
    password: {
        type: String,
        required: true,
        minLength: 6,
        maxlenth: 20,
    },
    // "admin" sees everything (payroll, users, every payment); "user" sees their own payments and dashboard
    role: {
        type: String,
        enum: ROLES,
        default: "user",
    },
},{
timestamps: true,
// never send the password hash back in API responses
toJSON: {
    transform(doc, ret) {
        delete ret.password;
        return ret;
    },
},
}
)

userSchema.pre("save", async function() {
    if (!this.isModified("password")) return;
    this.password = await bcrypt.hash(this.password, 10);
})


userSchema.methods.comparePassword = async function(password) {
    return await bcrypt.compare(password, this.password);
}
export const User = mongoose.model("User", userSchema);
