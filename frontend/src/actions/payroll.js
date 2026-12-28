"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { API_URL, getToken } from "@/lib/auth";
import { DEDUCTION_FIELDS, DETAIL_FIELDS, EARNING_FIELDS, computePayslip, isMonth } from "@/lib/payroll";

async function send(path, method, body) {
  const token = await getToken();
  if (!token) redirect("/login");

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return { error: "Cannot reach the server. Is the backend running?" };
  }
  if (res.status === 401) redirect("/login");

  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: data.message || `Request failed (status ${res.status}).` };
  return { data };
}

// Create or update one employee's payslip for a month
export async function savePayslip(prevState, formData) {
  const userId = String(formData.get("userId") ?? "");
  const month = String(formData.get("month") ?? "");
  const values = {};
  for (const { key } of DETAIL_FIELDS) values[key] = String(formData.get(key) ?? "").trim();
  values.note = String(formData.get("note") ?? "").trim();
  for (const key of ["workingDays", "lopDays", ...EARNING_FIELDS.map((f) => f.key), ...DEDUCTION_FIELDS.map((f) => f.key)]) {
    values[key] = String(formData.get(key) ?? "").trim();
  }

  if (!/^[a-f0-9]{24}$/i.test(userId) || !isMonth(month)) {
    return { error: "Something went wrong: reload the page and try again.", values };
  }

  const numbers = {};
  for (const [key, raw] of Object.entries(values)) {
    if (DETAIL_FIELDS.some((f) => f.key === key) || key === "note") continue;
    const n = raw === "" ? 0 : Number(raw);
    if (!Number.isFinite(n) || n < 0) {
      return { error: "Amounts and days must be numbers of 0 or more.", values };
    }
    numbers[key] = n;
  }
  if (!Number.isInteger(numbers.workingDays) || numbers.workingDays < 1 || numbers.workingDays > 31) {
    return { error: "Working days must be a whole number from 1 to 31.", values };
  }
  if (numbers.lopDays > numbers.workingDays) {
    return { error: "LOP days cannot be more than working days.", values };
  }
  if (values.pan && !/^[A-Za-z]{5}\d{4}[A-Za-z]$/.test(values.pan)) {
    return { error: "PAN must look like ABCDE1234F.", values };
  }
  if (computePayslip(numbers).net < 0) {
    return { error: "Deductions are more than the earnings (net pay would be negative).", values };
  }

  const { error } = await send(`/api/v1/payroll/${userId}/${month}`, "PUT", { ...values, ...numbers });
  if (error) return { error, values };

  refresh();
  return { error: null, success: true, savedAt: Date.now() };
}

// Email every saved payslip of the month to its employee
export async function sendPayslips(prevState, formData) {
  const month = String(formData.get("month") ?? "");
  // echoed back so the pop-up only shows the outcome of the send made since it was opened
  const attempt = String(formData.get("attempt") ?? "");
  if (!isMonth(month)) return { error: "Something went wrong: reload the page and try again.", attempt };

  const { data, error } = await send("/api/v1/payroll/send", "POST", { month });
  if (error) return { error, attempt };

  refresh();
  return { error: null, message: data.message, results: data.results, attempt };
}
