import "server-only";
import { API_URL, getToken } from "@/lib/auth";

// For route handlers the browser calls directly (e.g. polling for new messages):
// forwards the request to the backend with the login token and returns its JSON.
// A missing or expired login comes back as 401, so the page can send the user to /login.
export async function forwardJson(path, { method = "GET", body } = {}) {
  const token = await getToken();
  if (!token) return Response.json({ success: false, message: "Not logged in" }, { status: 401 });

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    return Response.json({ success: false, message: "Cannot reach the server. Is the backend running?" }, { status: 502 });
  }

  const data = await res.json().catch(() => ({ success: false, message: "Unexpected response from the server" }));
  return Response.json(data, { status: res.status, headers: { "Cache-Control": "private, no-store" } });
}
