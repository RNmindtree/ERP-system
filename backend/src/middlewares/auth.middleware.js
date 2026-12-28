import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

// Checks the "Authorization: Bearer <token>" header, then looks the user up so that
// a removed account stops working and a role change takes effect straight away.
// Sets req.userId, req.userRole and req.isAdmin.
const verifyJWT = async (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({ success: false, message: "Not authorized, no token" });
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({ success: false, message: "Not authorized, invalid or expired token" });
    }

    try {
        const user = await User.findById(decoded.id).select("role").lean();
        if (!user) {
            return res.status(401).json({ success: false, message: "Not authorized, account not found" });
        }
        req.userId = String(user._id);
        req.userRole = user.role || "user";
        req.isAdmin = req.userRole === "admin";
        next();
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// Use after verifyJWT on routes only admins may use
export const requireAdmin = (req, res, next) => {
    if (!req.isAdmin) {
        return res.status(403).json({ success: false, message: "Only admins can do this" });
    }
    next();
};

export default verifyJWT;
