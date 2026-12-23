import { forwardJson } from "@/lib/backend";

// GET /api/messages/unread: { count } of unread messages, for the menu badge
export async function GET() {
  return forwardJson("/api/v1/messages/unread");
}
