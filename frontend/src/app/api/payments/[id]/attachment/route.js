import { API_URL, getToken } from "@/lib/auth";

// GET /api/payments/<id>/attachment
// The browser can't send the login token to the backend itself (it's in an httpOnly cookie),
// so this route fetches the file with the token and passes it on.
export async function GET(request, { params }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) {
    return new Response("Attachment not found", { status: 404 });
  }

  const token = await getToken();
  if (!token) {
    return Response.redirect(new URL("/login", request.url));
  }

  let res;
  try {
    res = await fetch(`${API_URL}/api/v1/payments/attachment/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    return new Response("Cannot reach the server. Is the backend running?", { status: 502 });
  }

  if (res.status === 401) {
    return Response.redirect(new URL("/login", request.url));
  }
  if (!res.ok) {
    return new Response("Attachment not found", { status: res.status === 404 ? 404 : 502 });
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": res.headers.get("content-disposition") ?? "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
