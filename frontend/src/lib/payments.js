// Keep in sync with backend/src/middlewares/upload.middleware.js
export const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5 MB
export const ATTACHMENT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
export const ATTACHMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp";

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export function formatAmount(value) {
  return rupees.format(value);
}

export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
