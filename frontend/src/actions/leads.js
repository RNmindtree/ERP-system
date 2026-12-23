"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { API_URL, getToken } from "@/lib/auth";
import { CUSTOMER_SERVICES } from "@/lib/customers";
import { LEAD_STAGES } from "@/lib/leads";

const isId = (id) => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);

// Sends a request to the backend as the logged-in user. Returns { data } or { error }.
async function send(path, method, body, fallbackError) {
  const token = await getToken();
  if (!token) redirect("/login");

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return { error: "Cannot reach the server. Is the backend running?" };
  }

  if (res.status === 401) redirect("/login");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: data.message || fallbackError };
  return { data };
}

export async function createLead(prevState, formData) {
  const values = {
    name: String(formData.get("name") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    value: String(formData.get("value") ?? "").trim(),
    stage: String(formData.get("stage") ?? "NEW"),
    note: String(formData.get("note") ?? "").trim(),
  };

  if (!values.name || !values.phone) {
    return { error: "Name and phone are required.", values };
  }
  if (!LEAD_STAGES.includes(values.stage)) {
    return { error: "Please choose a stage from the list.", values };
  }
  const value = values.value === "" ? 0 : Number(values.value);
  if (!Number.isFinite(value) || value < 0) {
    return { error: "Value must be a number, 0 or more.", values };
  }

  const result = await send("/api/v1/leads/create", "POST", { ...values, value }, "Could not create the lead.");
  if (result.error) return { error: result.error, values };

  refresh();
  return { error: null, success: true, savedAt: Date.now() };
}

// Called when a card is dragged to another stage
export async function moveLead(id, stage) {
  if (!isId(id)) return { error: "Unknown lead." };
  if (!LEAD_STAGES.includes(stage)) return { error: "Unknown stage." };

  const result = await send(`/api/v1/leads/update/${id}`, "PATCH", { stage }, "Could not move the lead.");
  if (result.error) return { error: result.error };

  refresh();
  return { error: null };
}

// Turns a lead into a customer under the chosen service
export async function convertLead(prevState, formData) {
  const id = String(formData.get("id") ?? "");
  const values = {
    service: String(formData.get("service") ?? ""),
    email: String(formData.get("email") ?? "").trim(),
  };

  if (!isId(id)) return { error: "Unknown lead.", values };
  if (!CUSTOMER_SERVICES.includes(values.service)) {
    return { error: "Please choose where to add this customer.", values };
  }
  if (!values.email) return { error: "An email is needed to create the customer.", values };

  const result = await send(`/api/v1/leads/convert/${id}`, "POST", values, "Could not convert the lead.");
  if (result.error) return { error: result.error, values };

  refresh();
  const { customer } = result.data;
  return { error: null, success: true, customer: { _id: customer._id, name: customer.name, service: customer.service } };
}
