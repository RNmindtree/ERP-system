import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";

// Uploaded files are saved in <project>/backend/uploads (not public: they are only sent to logged-in users)
export const UPLOAD_DIR = path.resolve(import.meta.dirname, "..", "..", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_TYPES = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
};

const storage = multer.diskStorage({
    destination: UPLOAD_DIR,
    // random name, so a file can never overwrite another or escape the folder
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + ALLOWED_TYPES[file.mimetype]),
});

const upload = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE, files: 1 },
    fileFilter: (req, file, cb) => {
        if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
        const err = new Error("Only PDF, JPG, PNG or WEBP files are allowed");
        err.code = "INVALID_FILE_TYPE";
        cb(err);
    },
});

// Accepts one optional file in the "attachment" field and turns upload errors into 400 responses
export const uploadAttachment = (req, res, next) => {
    upload.single("attachment")(req, res, (err) => {
        if (!err) return next();

        let message = "Could not upload the file";
        if (err.code === "LIMIT_FILE_SIZE") message = "File is too large (max 5 MB)";
        else if (err.code === "INVALID_FILE_TYPE") message = err.message;
        else if (err.code === "LIMIT_UNEXPECTED_FILE") message = "Only one file, in the attachment field, is allowed";

        res.status(400).json({ success: false, message });
    });
};
