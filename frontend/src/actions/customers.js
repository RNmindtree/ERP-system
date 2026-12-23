"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { API_URL, getToken } from "@/lib/auth";
import { CUSTOMER_SERVICES } from "@/lib/customers";

export async function createCustomer(prevState, formData) {
  const values = {
    name: String(formData.get("name") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    service: String(formData.get("service") ?? ""),
    note: String(formData.get("note") ?? "").trim(),
  };

  if (!values.name || !values.phone || !values.email || !values.service) {
    return { error: "Name, phone, email and service are required.", values };
  }
  if (!CUSTOMER_SERVICES.includes(values.service)) {
    return { error: "Please choose a service from the list.", values };
  }

  const token = await getToken();
  if (!token) redirect("/login");

  let res;
  try {
    res = await fetch(`${API_URL}/api/v1/customers/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(values),
      cache: "no-store",
    });
  } catch {
    return { error: "Cannot reach the server. Is the backend running?", values };
  }

  if (res.status === 401) redirect("/login");

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return { error: data.message || "Could not create the customer.", values };
  }

  // Saved: reload the customers list on the page and tell the form to close
  refresh();
  return { error: null, success: true, savedAt: Date.now() };
}

// Called when a card is dragged to another column on the kanban board
export async function moveCustomer(id, service) {
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) {
    return { error: "Unknown customer." };
  }
  if (!CUSTOMER_SERVICES.includes(service)) {
    return { error: "Unknown service." };
  }

  const token = await getToken();
  if (!token) redirect("/login");

  let res;
  try {
    res = await fetch(`${API_URL}/api/v1/customers/update/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ service }),
      cache: "no-store",
    });
  } catch {
    return { error: "Cannot reach the server. Is the backend running?" };
  }

  if (res.status === 401) redirect("/login");

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return { error: data.message || "Could not move the customer." };
  }

  refresh();
  return { error: null };
}
