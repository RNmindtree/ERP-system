import PDFDocument from "pdfkit";
import { amountInWords, computePayslip, formatMoney, monthLabel } from "./payroll.js";

export const COMPANY_NAME = "Mindtree Nursing Solution";

const NAVY = "#0d2440";
const BLUE = "#244178";
const LIGHT = "#e7f0fa";
const LINE = "#c3d1e2";
const TEXT = "#1a2633";
const MUTED = "#5a6a76";

// only the last 4 digits of the bank account are printed
const maskAccount = (acc) => (acc ? `XXXX${acc.slice(-4)}` : "-");

// Builds the payslip PDF and resolves with its bytes (a Buffer).
// payslip: a Payslip document, user: { username, email }
export function payslipPdf(payslip, user) {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ size: "A4", margin: 48, info: { Title: `Payslip ${payslip.month}`, Author: COMPANY_NAME } });
        const chunks = [];
        doc.on("data", (c) => chunks.push(c));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        const calc = computePayslip(payslip);
        const left = 48;
        const width = doc.page.width - 96;
        const rs = (n) => `Rs. ${formatMoney(n)}`;

        // header band
        doc.rect(0, 0, doc.page.width, 92).fill(NAVY);
        doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(20).text(COMPANY_NAME, left, 30);
        doc.fillColor("#f1cb7a").font("Helvetica").fontSize(11).text(`Payslip for ${monthLabel(payslip.month)}`, left, 58);

        // employee details, two columns
        let y = 120;
        const details = [
            ["Employee name", user.username],
            ["Employee code", payslip.employeeCode || "-"],
            ["Designation", payslip.designation || "-"],
            ["Department", payslip.department || "-"],
            ["Email", user.email],
            ["PAN", payslip.pan || "-"],
            ["Bank account", maskAccount(payslip.bankAccount)],
            ["Pay period", monthLabel(payslip.month)],
            ["Working days", String(calc.workingDays)],
            ["Paid days", String(calc.paidDays)],
            ["Loss of pay (LOP) days", String(calc.lopDays)],
        ];
        const colW = width / 2;
        details.forEach(([label, value], i) => {
            const x = left + (i % 2) * colW;
            const rowY = y + Math.floor(i / 2) * 22;
            doc.fillColor(MUTED).font("Helvetica").fontSize(9).text(label, x, rowY, { width: 120 });
            doc.fillColor(TEXT).font("Helvetica-Bold").fontSize(10).text(value, x + 125, rowY - 1, { width: colW - 130 });
        });
        y += Math.ceil(details.length / 2) * 22 + 16;

        // earnings and deductions tables side by side
        const tableW = (width - 16) / 2;
        const rowH = 22;
        const drawTable = (x, title, rows, totalLabel, total) => {
            doc.rect(x, y, tableW, rowH).fill(BLUE);
            doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(10)
                .text(title, x + 10, y + 7)
                .text("Amount", x, y + 7, { width: tableW - 10, align: "right" });
            let rowY = y + rowH;
            rows.forEach(([label, amount], i) => {
                if (i % 2 === 1) doc.rect(x, rowY, tableW, rowH).fill(LIGHT);
                // a filler row (no label) keeps both tables the same height and stays empty
                if (label) {
                    doc.fillColor(TEXT).font("Helvetica").fontSize(9.5)
                        .text(label, x + 10, rowY + 7, { width: tableW - 110 })
                        .text(rs(amount), x, rowY + 7, { width: tableW - 10, align: "right" });
                }
                rowY += rowH;
            });
            doc.moveTo(x, rowY).lineTo(x + tableW, rowY).strokeColor(LINE).lineWidth(1).stroke();
            doc.fillColor(TEXT).font("Helvetica-Bold").fontSize(10)
                .text(totalLabel, x + 10, rowY + 7)
                .text(rs(total), x, rowY + 7, { width: tableW - 10, align: "right" });
            doc.rect(x, y, tableW, rowY + rowH - y).strokeColor(LINE).lineWidth(1).stroke();
            return rowY + rowH;
        };

        // pad the shorter table so both have the same height
        const earningRows = calc.earnings.map((e) => [e.label, e.amount]);
        const deductionRows = calc.deductions.map((d) => [d.label, d.amount]);
        while (earningRows.length < deductionRows.length) earningRows.push(["", 0]);
        const end1 = drawTable(left, "Earnings", earningRows, "Gross earnings", calc.gross);
        const end2 = drawTable(left + tableW + 16, "Deductions", deductionRows, "Total deductions", calc.totalDeductions);
        y = Math.max(end1, end2) + 20;

        // net pay box
        doc.rect(left, y, width, 58).fill(LIGHT);
        doc.fillColor(MUTED).font("Helvetica").fontSize(10).text("Net pay", left + 14, y + 12);
        doc.fillColor(NAVY).font("Helvetica-Bold").fontSize(18).text(rs(calc.net), left + 14, y + 26);
        doc.fillColor(MUTED).font("Helvetica").fontSize(9)
            .text(amountInWords(Math.max(calc.net, 0)), left + width / 2 - 20, y + 22, { width: width / 2 + 6, align: "right" });
        y += 78;

        if (payslip.note) {
            doc.fillColor(MUTED).font("Helvetica").fontSize(9).text("Note", left, y);
            doc.fillColor(TEXT).fontSize(10).text(payslip.note, left, y + 13, { width });
            y = doc.y + 16;
        }

        doc.fillColor(MUTED).font("Helvetica-Oblique").fontSize(8.5)
            .text("This is a computer-generated payslip and does not need a signature.", left, Math.max(y, 740), { width, align: "center" });

        doc.end();
    });
}
