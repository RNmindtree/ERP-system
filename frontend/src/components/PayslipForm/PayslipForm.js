"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { savePayslip } from "@/actions/payroll";
import { DEDUCTION_FIELDS, DETAIL_FIELDS, EARNING_FIELDS, computePayslip, monthLabel } from "@/lib/payroll";
import { formatAmount } from "@/lib/payments";
import FormField from "@/components/FormField/FormField";
import Button from "@/components/Button/Button";
import Alert from "@/components/Alert/Alert";
import styles from "./PayslipForm.module.css";

const NUMBER_KEYS = ["workingDays", "lopDays", ...EARNING_FIELDS.map((f) => f.key), ...DEDUCTION_FIELDS.map((f) => f.key)];

function startValues(initial, defaultWorkingDays) {
  const v = { workingDays: defaultWorkingDays, lopDays: 0, note: "" };
  for (const { key } of DETAIL_FIELDS) v[key] = initial?.[key] ?? "";
  for (const key of NUMBER_KEYS) v[key] = initial?.[key] ?? v[key] ?? "";
  if (initial) v.note = initial.note ?? "";
  return v;
}

// Button that opens one employee's payslip for the month in a pop-up.
// initial: the saved payslip, a draft copied from an earlier month, or null for a blank form.
export default function PayslipForm({ user, month, initial, defaultWorkingDays, buttonLabel, buttonVariant = "secondary" }) {
  const dialogRef = useRef(null);
  const [state, formAction, pending] = useActionState(savePayslip, { error: null });
  const [values, setValues] = useState(() => startValues(initial, defaultWorkingDays));
  const totals = computePayslip(values);

  useEffect(() => {
    if (state?.success) dialogRef.current?.close();
  }, [state]);

  function open() {
    setValues(startValues(initial, defaultWorkingDays));
    dialogRef.current?.showModal();
  }

  // keep the totals at the bottom up to date while typing
  function handleChange(e) {
    const { name, value } = e.target;
    if (name) setValues((v) => ({ ...v, [name]: value }));
  }

  const field = (key, label, extra = {}) => (
    <FormField
      key={key}
      label={label}
      name={key}
      value={values[key]}
      onChange={handleChange}
      {...extra}
    />
  );
  const money = (key, label) =>
    field(key, label, { type: "number", min: "0", step: "0.01", inputMode: "decimal", placeholder: "0" });

  return (
    <>
      <Button variant={buttonVariant} small onClick={open}>
        {buttonLabel}
      </Button>

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby={`payslip-${user._id}`}>
        <div className={styles.header}>
          <div>
            <h2 id={`payslip-${user._id}`} className={styles.title}>
              {user.username}
            </h2>
            <p className={styles.subtitle}>
              Payslip for {monthLabel(month)} · {user.email}
            </p>
          </div>
          <button type="button" className={styles.close} onClick={() => dialogRef.current?.close()} aria-label="Close">
            ×
          </button>
        </div>

        {initial?.fromMonth && (
          <p className={styles.notice}>
            Copied from {monthLabel(initial.fromMonth)}. Check the days, bonus and deductions, then save.
          </p>
        )}

        <form action={formAction} className={styles.form}>
          <input type="hidden" name="userId" value={user._id} />
          <input type="hidden" name="month" value={month} />

          <fieldset className={styles.group}>
            <legend>Employee details</legend>
            <div className={styles.grid}>
              {DETAIL_FIELDS.map((f) =>
                field(f.key, f.label, { maxLength: f.maxLength, placeholder: "Optional" })
              )}
            </div>
          </fieldset>

          <fieldset className={styles.group}>
            <legend>Attendance</legend>
            <div className={styles.grid}>
              {field("workingDays", "Working days", { type: "number", min: "1", max: "31", step: "1", required: true })}
              {field("lopDays", "Loss of pay (LOP) days", {
                type: "number",
                min: "0",
                max: "31",
                step: "0.5",
                hint: `Paid days: ${totals.paidDays}`,
              })}
            </div>
          </fieldset>

          <div className={styles.columns}>
            <fieldset className={styles.group}>
              <legend>Earnings (full month)</legend>
              {EARNING_FIELDS.map((f) => money(f.key, f.label))}
              <p className={styles.hint}>Basic, HRA and allowances are reduced for LOP days. Bonus is not.</p>
            </fieldset>
            <fieldset className={styles.group}>
              <legend>Deductions</legend>
              {DEDUCTION_FIELDS.map((f) => money(f.key, f.label))}
            </fieldset>
          </div>

          {field("note", "Note on the payslip", { as: "textarea", maxLength: 500, placeholder: "Optional" })}

          <dl className={styles.totals}>
            <div>
              <dt>Gross earnings</dt>
              <dd>{formatAmount(totals.gross)}</dd>
            </div>
            <div>
              <dt>Deductions</dt>
              <dd>− {formatAmount(totals.totalDeductions)}</dd>
            </div>
            <div className={styles.net}>
              <dt>Net pay</dt>
              <dd>{formatAmount(totals.net)}</dd>
            </div>
          </dl>

          <Alert>{state?.error}</Alert>

          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save payslip"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
