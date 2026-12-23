"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { API_URL, getToken } from "@/lib/auth";
import { ATTACHMENT_TYPES, MAX_ATTACHMENT_SIZE } from "@/lib/payments";

export async function createPayment(prevState, formData) {
  const values = {
    customer: String(formData.get("customer") ?? ""),
    date: String(formData.get("date") ?? ""),
    amount: String(formData.get("amount") ?? "").trim(),
    note: String(formData.get("note") ?? "").trim(),
  };
  const file = formData.get("attachment");
  const hasFile = file && typeof file === "object" && file.size > 0;

  if (!values.customer || !values.date || !values.amount) {
    return { error: "Customer, date and amount are required.", values };
  }
  if (!/^[a-f0-9]{24}$/i.test(values.customer)) {
    return { error: "Please choose a customer from the list.", values };
  }
  const amount = Number(values.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "Amount must be a number more than 0.", values };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date)) {
    return { error: "Please choose a valid date.", values };
  }
  if (hasFile && !ATTACHMENT_TYPES.includes(file.type)) {
    return { error: "The attachment must be a PDF, JPG, PNG or WEBP file.", values };
  }
  if (hasFile && file.size > MAX_ATTACHMENT_SIZE) {
    return { error: "The attachment is too large (max 5 MB).", values };
  }

  const token = await getToken();
  if (!token) redirect("/login");

  // forward the form to the backend as multipart/form-data (fetch sets the header itself)
  const body = new FormData();
  for (const [key, value] of Object.entries(values)) body.append(key, value);
  if (hasFile) body.append("attachment", file, file.name);

  let res;
  try {
    res = await fetch(`${API_URL}/api/v1/payments/create`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body,
      cache: "no-store",
    });
  } catch {
    return { error: "Cannot reach the server. Is the backend running?", values };
  }

  if (res.status === 401) redirect("/login");

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return { error: data.message || "Could not save the payment.", values };
  }

  // Saved: reload the payments list on the page and tell the form to close
  refresh();
  return { error: null, success: true, savedAt: Date.now() };
}
