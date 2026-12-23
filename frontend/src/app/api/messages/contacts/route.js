import { forwardJson } from "@/lib/backend";

// GET /api/messages/contacts: everyone you can message, with the last message and unread count
export async function GET() {
  return forwardJson("/api/v1/messages/contacts");
}
