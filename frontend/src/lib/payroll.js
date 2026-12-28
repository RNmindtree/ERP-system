// Payslip fields and maths. Keep in sync with backend/src/config/payroll.js

export const EARNING_FIELDS = [
  { key: "basic", label: "Basic salary", prorated: true },
  { key: "hra", label: "HRA", prorated: true },
  { key: "allowances", label: "Other allowances", prorated: true },
  { key: "bonus", label: "Bonus / incentive", prorated: false },
];

export const DEDUCTION_FIELDS = [
  { key: "pf", label: "PF" },
  { key: "esi", label: "ESI" },
  { key: "professionalTax", label: "Professional tax" },
  { key: "tds", label: "TDS (income tax)" },
  { key: "otherDeductions", label: "Other deductions" },
];

export const DETAIL_FIELDS = [
  { key: "employeeCode", label: "Employee code", maxLength: 40 },
  { key: "designation", label: "Designation", maxLength: 80 },
  { key: "department", label: "Department", maxLength: 80 },
  { key: "pan", label: "PAN", maxLength: 10 },
  { key: "bankAccount", label: "Bank account no.", maxLength: 30 },
];

const round2 = (n) => Math.round(n * 100) / 100;

export const isMonth = (m) => typeof m === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);

// this month in India, "2026-12"
export function currentMonth() {
  return new Date().toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).slice(0, 7);
}

// "2026-12", +1 -> "2027-01"
export function shiftMonth(month, by) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

// "2026-12" -> "December 2026"
export function monthLabel(month) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

// gross, deductions and net from the form values; basic, HRA and allowances are cut for LOP days
export function computePayslip(values) {
  const workingDays = Number(values.workingDays) || 0;
  const lopDays = Math.min(Number(values.lopDays) || 0, workingDays);
  const ratio = workingDays > 0 ? (workingDays - lopDays) / workingDays : 0;
  const gross = round2(
    EARNING_FIELDS.reduce((sum, f) => sum + round2((Number(values[f.key]) || 0) * (f.prorated ? ratio : 1)), 0)
  );
  const totalDeductions = round2(DEDUCTION_FIELDS.reduce((sum, f) => sum + (Number(values[f.key]) || 0), 0));
  return { paidDays: workingDays - lopDays, gross, totalDeductions, net: round2(gross - totalDeductions) };
}
