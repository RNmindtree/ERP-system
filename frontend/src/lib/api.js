import "server-only";
import { redirect } from "next/navigation";
import { API_URL, getToken } from "@/lib/auth";

// GET a backend route as the logged-in user. Sends the user to /login if the token is missing or expired.
// Returns the JSON body, or { error, status } when the request fails.
async function apiGet(path, what) {
  const token = await getToken();
  if (!token) redirect("/login");

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    return { error: "Cannot reach the server. Is the backend running?" };
  }

  if (res.status === 401) redirect("/login");
  if (!res.ok) return { error: `Could not load ${what} (status ${res.status}).`, status: res.status };

  return res.json();
}

// Returns { customers } or { error }. Each customer includes totalPaid and paymentCount.
export async function getCustomers() {
  const data = await apiGet("/api/v1/customers/getCustomers", "customers");
  return data.error ? { error: data.error } : { customers: data.customers };
}

// Returns { customer }, { notFound: true } or { error }
export async function getCustomer(id) {
  const data = await apiGet(`/api/v1/customers/getCustomer/${encodeURIComponent(id)}`, "the customer");
  if (data.status === 404) return { notFound: true };
  return data.error ? { error: data.error } : { customer: data.customer };
}

// All payments, or only one customer's. Returns { payments } or { error }
export async function getPayments(customerId) {
  const query = customerId ? `?customer=${encodeURIComponent(customerId)}` : "";
  const data = await apiGet(`/api/v1/payments/getPayments${query}`, "payments");
  return data.error ? { error: data.error } : { payments: data.payments };
}

// Returns { stats } or { error }
export async function getCustomerStats() {
  const data = await apiGet("/api/v1/customers/stats", "dashboard");
  return data.error ? { error: data.error } : { stats: data.stats };
}

// Open leads. Returns { leads, convertedCount } or { error }
export async function getLeads() {
  const data = await apiGet("/api/v1/leads/getLeads", "leads");
  return data.error ? { error: data.error } : { leads: data.leads, convertedCount: data.convertedCount };
}

// Everything that happened to a customer, newest first. Returns { events } or { error }
export async function getCustomerTimeline(id) {
  const data = await apiGet(`/api/v1/customers/timeline/${encodeURIComponent(id)}`, "the timeline");
  return data.error ? { error: data.error } : { events: data.events };
}

// Every employee with their payslip (or a draft) for "2026-12".
// Returns { rows, totals, defaultWorkingDays, emailReady } or { error }
export async function getPayroll(month) {
  const data = await apiGet(`/api/v1/payroll?month=${encodeURIComponent(month)}`, "payroll");
  if (data.error) return { error: data.error };
  const { rows, totals, defaultWorkingDays, emailReady } = data;
  return { rows, totals, defaultWorkingDays, emailReady };
}

// Everyone you can message. Returns { contacts } or { error }
export async function getMessageContacts() {
  const data = await apiGet("/api/v1/messages/contacts", "messages");
  return data.error ? { error: data.error } : { contacts: data.contacts };
}

// The logged-in user. Returns { user: { _id, username, email, role } } or { error }
export async function getMe() {
  const data = await apiGet("/api/v1/users/me", "your account");
  return data.error ? { error: data.error } : { user: data.user };
}
