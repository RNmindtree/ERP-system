import { forwardJson } from "@/lib/backend";

// GET /api/me: { user: { _id, username, email, role } } for the menu (which links to show)
export async function GET() {
  return forwardJson("/api/v1/users/me");
}
