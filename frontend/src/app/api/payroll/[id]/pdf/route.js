import { API_URL, getToken } from "@/lib/auth";

// GET /api/payroll/<payslip id>/pdf
// Fetches the payslip PDF from the backend with the login token (kept in an httpOnly cookie) and passes it on.
export async function GET(request, { params }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) {
    return new Response("Payslip not found", { status: 404 });
  }

  const token = await getToken();
  if (!token) {
    return Response.redirect(new URL("/login", request.url));
  }

  let res;
  try {
    res = await fetch(`${API_URL}/api/v1/payroll/pdf/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    return new Response("Cannot reach the server. Is the backend running?", { status: 502 });
  }

  if (res.status === 401) {
    return Response.redirect(new URL("/login", request.url));
  }
  if (res.status === 403) {
    return new Response("Only admins can open payslips", { status: 403 });
  }
  if (!res.ok) {
    return new Response("Payslip not found", { status: res.status === 404 ? 404 : 502 });
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": res.headers.get("content-disposition") ?? "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
