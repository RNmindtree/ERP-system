import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User, ROLES } from "../models/user.model.js";


// Admins only (see the route): add an account for a colleague, as "user" unless role "admin" is given
const registerUser = async (req, res) => {
    try {
        const {username, email, password, role = "user"} = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({success: false, message: "All fields are required"});
        }
        if (!ROLES.includes(role)) {
            return res.status(400).json({success: false, message: "Role must be admin or user"});
        }

        const existingUser = await User.findOne({email:email.toLowerCase()});

     if (existingUser) {
            return res.status(400).json({success: false, message: "User with this email already exists"});
        }

        if (await User.findOne({username: username.toLowerCase().trim()})) {
            return res.status(400).json({success: false, message: "This username is already taken"});
        }
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({success: false, message: "Please enter a valid email address"});
        }
const user = await User.create({username, email: email.toLowerCase(), password, role});

res.status(201).json({success: true, message: "User added successfully", user});
    } catch (error) {
        if (error.name === "ValidationError") {
            // e.g. username shorter than 3 or password shorter than 6 characters
            const message = Object.values(error.errors).map((e) => e.message).join(", ");
            return res.status(400).json({success: false, message});
        }
        res.status(500).json({success: false, message: error.message});
    }
};



const loginUser = async (req, res) => {
    try {
        const {email, password} = req.body;

        if (!email || !password) {
            return res.status(400).json({success: false, message: "Email and password are required"});
        }

        const user = await User.findOne({email:email.toLowerCase()});

     if (!user) {
            return res.status(400).json({success: false, message: "Invalid credentials"});
        }
const isMatch = await user.comparePassword(password);
if (!isMatch) {
            return res.status(400).json({success: false, message: "Invalid credentials"});
        }

const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
});

res.status(200).json({success: true, message: "User logged in successfully", user, token});
    } catch (error) {
        res.status(500).json({success: false, message: error.message});
    }
};

const logoutUser = async (req, res) => {
try {
    const {email} = req.body;
const user = await User.findOne({email});

if (!user)
    return res.status(400).json({success: false, message: "User not found"});

res.status(200).json({success: true, message: "User logged out successfully"});


} catch (error) {
    res.status(500).json({success: false, message: error.message});
}
};

// Admins only (see the route)
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password").sort({ createdAt: -1 });
        res.status(200).json({success: true, count: users.length, users});
    } catch (error) {
        res.status(500).json({success: false, message: error.message});
    }
};

// GET /users/me: the logged-in user, so the app knows which pages to show
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("username email role");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        res.status(200).json({ success: true, user: { ...user.toJSON(), role: user.role || "user" } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PATCH /users/:id/password  { newPassword, currentPassword? }
// Your own password needs the current one; only an admin can reset someone else's.
const changePassword = async (req, res) => {
    try {
        const { newPassword, currentPassword } = req.body;
        if (typeof newPassword !== "string" || newPassword.length < 6) {
            return res.status(400).json({ success: false, message: "New password must be at least 6 characters" });
        }
        if (newPassword.length > 100) {
            return res.status(400).json({ success: false, message: "New password is too long" });
        }

        const isSelf = String(req.params.id) === String(req.userId);
        if (!isSelf && !req.isAdmin) {
            return res.status(403).json({ success: false, message: "Only admins can change another user's password" });
        }

        const user = mongoose.isValidObjectId(req.params.id) ? await User.findById(req.params.id) : null;
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        if (isSelf) {
            if (!currentPassword || !(await user.comparePassword(currentPassword))) {
                return res.status(400).json({ success: false, message: "Your current password is not correct" });
            }
        }

        user.password = newPassword; // hashed by the model before saving
        await user.save();
        res.status(200).json({ success: true, message: `Password changed for ${user.username}` });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PATCH /users/:id/role  { role: "admin" | "user" }  (admins only, see the route)
// You cannot change your own role, so there is always at least one admin left.
const setRole = async (req, res) => {
    try {
        const { role } = req.body;
        if (!ROLES.includes(role)) {
            return res.status(400).json({ success: false, message: "Role must be admin or user" });
        }
        if (String(req.params.id) === String(req.userId)) {
            return res.status(400).json({ success: false, message: "You cannot change your own role" });
        }

        const user = mongoose.isValidObjectId(req.params.id)
            ? await User.findByIdAndUpdate(req.params.id, { $set: { role } }, { new: true, runValidators: true })
            : null;
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        res.status(200).json({ success: true, message: `${user.username} is now ${role === "admin" ? "an admin" : "a user"}`, user });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export {registerUser, loginUser, logoutUser, getAllUsers, changePassword, getMe, setRole };
