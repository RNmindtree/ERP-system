import { forwardJson } from "@/lib/backend";

const isId = (id) => /^[a-f0-9]{24}$/i.test(id);
const notFound = () => Response.json({ success: false, message: "User not found" }, { status: 404 });

// GET /api/messages/<userId>: the conversation with that user (marks their messages as read)
export async function GET(request, { params }) {
  const { userId } = await params;
  if (!isId(userId)) return notFound();
  return forwardJson(`/api/v1/messages/with/${userId}`);
}

// POST /api/messages/<userId> { text }: send them a message
export async function POST(request, { params }) {
  const { userId } = await params;
  if (!isId(userId)) return notFound();

  const body = await request.json().catch(() => ({}));
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return Response.json({ success: false, message: "Message cannot be empty" }, { status: 400 });
  if (text.length > 2000) {
    return Response.json({ success: false, message: "Message is too long (max 2000 characters)" }, { status: 400 });
  }

  return forwardJson("/api/v1/messages/send", { method: "POST", body: { to: userId, text } });
}
