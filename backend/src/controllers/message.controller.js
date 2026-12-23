import mongoose from "mongoose";
import { Message } from "../models/message.model.js";
import { User } from "../models/user.model.js";

const THREAD_LIMIT = 200; // newest messages loaded per conversation

// shape sent to the frontend; "mine" tells it which side to draw the bubble on
const toJSON = (m, me) => ({
    _id: m._id,
    text: m.text,
    createdAt: m.createdAt,
    readAt: m.readAt,
    mine: String(m.from) === String(me),
});

// Everyone else, with the last message and unread count of each conversation.
// People you have talked to most recently come first.
const getContacts = async (req, res) => {
    try {
        const me = new mongoose.Types.ObjectId(req.userId);

        const [users, summaries] = await Promise.all([
            User.find({ _id: { $ne: me } }).select("username email").sort({ username: 1 }),
            Message.aggregate([
                { $match: { $or: [{ from: me }, { to: me }] } },
                { $sort: { createdAt: -1 } },
                {
                    $group: {
                        _id: { $cond: [{ $eq: ["$from", me] }, "$to", "$from"] },
                        last: { $first: "$$ROOT" },
                        unread: {
                            $sum: { $cond: [{ $and: [{ $eq: ["$to", me] }, { $eq: ["$readAt", null] }] }, 1, 0] },
                        },
                    },
                },
            ]),
        ]);

        const byUser = Object.fromEntries(summaries.map((s) => [String(s._id), s]));
        const contacts = users.map((u) => {
            const s = byUser[String(u._id)];
            return {
                _id: u._id,
                username: u.username,
                email: u.email,
                lastMessage: s ? toJSON(s.last, me) : null,
                unread: s?.unread ?? 0,
            };
        });
        contacts.sort((a, b) => {
            const at = a.lastMessage ? new Date(a.lastMessage.createdAt) : 0;
            const bt = b.lastMessage ? new Date(b.lastMessage.createdAt) : 0;
            return bt - at || a.username.localeCompare(b.username);
        });

        res.status(200).json({ success: true, contacts });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// The conversation with one user, oldest first. Opening it marks their messages to you as read.
const getThread = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.userId)) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        const other = await User.findById(req.params.userId).select("username email");
        if (!other || String(other._id) === String(req.userId)) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const me = req.userId;
        await Message.updateMany({ from: other._id, to: me, readAt: null }, { readAt: new Date() });

        const messages = await Message.find({
            $or: [
                { from: me, to: other._id },
                { from: other._id, to: me },
            ],
        })
            .sort({ createdAt: -1 })
            .limit(THREAD_LIMIT);

        res.status(200).json({
            success: true,
            user: { _id: other._id, username: other.username, email: other.email },
            messages: messages.reverse().map((m) => toJSON(m, me)),
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const sendMessage = async (req, res) => {
    try {
        const { to } = req.body;
        const text = String(req.body.text ?? "").trim();

        if (!mongoose.isValidObjectId(to) || String(to) === String(req.userId)) {
            return res.status(400).json({ success: false, message: "Choose someone to message" });
        }
        if (!text) {
            return res.status(400).json({ success: false, message: "Message cannot be empty" });
        }
        if (!(await User.exists({ _id: to }))) {
            return res.status(400).json({ success: false, message: "User not found" });
        }

        const message = await Message.create({ from: req.userId, to, text });
        res.status(201).json({ success: true, message: toJSON(message, req.userId) });
    } catch (error) {
        if (error.name === "ValidationError") {
            const message = Object.values(error.errors).map((e) => e.message).join(", ");
            return res.status(400).json({ success: false, message });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// Number of unread messages to me, for the badge in the menu
const getUnreadCount = async (req, res) => {
    try {
        const count = await Message.countDocuments({ to: req.userId, readAt: null });
        res.status(200).json({ success: true, count });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export { getContacts, getThread, sendMessage, getUnreadCount };
