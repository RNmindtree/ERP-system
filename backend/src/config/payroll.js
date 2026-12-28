// Payslip maths, shared by the payroll API, the PDF and the email.
// Keep in sync with frontend/src/lib/payroll.js

export const EARNING_FIELDS = [
    { key: "basic", label: "Basic salary", prorated: true },
    { key: "hra", label: "House rent allowance (HRA)", prorated: true },
    { key: "allowances", label: "Other allowances", prorated: true },
    { key: "bonus", label: "Bonus / incentive", prorated: false },
];

export const DEDUCTION_FIELDS = [
    { key: "pf", label: "Provident fund (PF)" },
    { key: "esi", label: "ESI" },
    { key: "professionalTax", label: "Professional tax" },
    { key: "tds", label: "Income tax (TDS)" },
    { key: "otherDeductions", label: "Other deductions" },
];

export const DETAIL_FIELDS = ["employeeCode", "designation", "department", "pan", "bankAccount"];

const round2 = (n) => Math.round(n * 100) / 100;

export const isMonth = (m) => typeof m === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);

// number of days in "2026-12"
export const daysInMonth = (month) => {
    const [y, m] = month.split("-").map(Number);
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
};

// "2026-12" -> "December 2026"
export const monthLabel = (month) => {
    const [y, m] = month.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
};

// Earned amounts and totals for a payslip (plain object or document)
export function computePayslip(p) {
    const workingDays = Number(p.workingDays) || 0;
    const lopDays = Math.min(Number(p.lopDays) || 0, workingDays);
    const paidDays = workingDays - lopDays;
    const ratio = workingDays > 0 ? paidDays / workingDays : 0;

    const earnings = EARNING_FIELDS.map((f) => {
        const rate = Number(p[f.key]) || 0;
        return { ...f, rate, amount: round2(f.prorated ? rate * ratio : rate) };
    });
    const deductions = DEDUCTION_FIELDS.map((f) => ({ ...f, amount: round2(Number(p[f.key]) || 0) }));

    const gross = round2(earnings.reduce((sum, e) => sum + e.amount, 0));
    const totalDeductions = round2(deductions.reduce((sum, d) => sum + d.amount, 0));
    return { workingDays, lopDays, paidDays, earnings, deductions, gross, totalDeductions, net: round2(gross - totalDeductions) };
}

// 125000.5 -> "1,25,000.50"
export const formatMoney = (n) =>
    Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Indian numbering in words: 125000 -> "One Lakh Twenty Five Thousand"
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
    "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function belowHundred(n) {
    return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
}

function belowThousand(n) {
    const h = Math.floor(n / 100);
    const rest = n % 100;
    return [h ? `${ONES[h]} Hundred` : "", rest ? belowHundred(rest) : ""].filter(Boolean).join(" ");
}

function integerToWords(n) {
    if (n === 0) return "Zero";
    const parts = [];
    const crore = Math.floor(n / 10000000);
    const lakh = Math.floor((n % 10000000) / 100000);
    const thousand = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;
    if (crore) parts.push(`${integerToWords(crore)} Crore`);
    if (lakh) parts.push(`${belowHundred(lakh)} Lakh`);
    if (thousand) parts.push(`${belowHundred(thousand)} Thousand`);
    if (rest) parts.push(belowThousand(rest));
    return parts.join(" ");
}

export function amountInWords(amount) {
    const rupees = Math.floor(amount);
    const paise = Math.round((amount - rupees) * 100);
    return `Rupees ${integerToWords(rupees)}${paise ? ` and ${belowHundred(paise)} Paise` : ""} Only`;
}
