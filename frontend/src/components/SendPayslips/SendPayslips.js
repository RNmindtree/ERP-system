"use client";

import { useActionState, useRef, useState } from "react";
import { sendPayslips } from "@/actions/payroll";
import { monthLabel } from "@/lib/payroll";
import Button from "@/components/Button/Button";
import Alert from "@/components/Alert/Alert";
import styles from "./SendPayslips.module.css";

// "Send payslips" button: asks for confirmation, emails every saved payslip of the month, shows who got it.
// rows: the payroll rows of the page, emailReady: false when the backend has no email key yet
export default function SendPayslips({ month, rows, emailReady }) {
  const dialogRef = useRef(null);
  const [state, formAction, pending] = useActionState(sendPayslips, { error: null });
  // results and errors are only shown for a send made since the pop-up was last opened
  const [opened, setOpened] = useState(0);
  const fresh = state?.attempt === String(opened);

  const ready = rows.filter((r) => r.payslip);
  const missing = rows.filter((r) => !r.payslip);
  const results = fresh ? state.results : null;

  return (
    <>
      <Button
        onClick={() => {
          setOpened((n) => n + 1);
          dialogRef.current?.showModal();
        }}
        disabled={ready.length === 0}
      >
        Send payslips
      </Button>

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="send-payslips-title">
        <div className={styles.header}>
          <h2 id="send-payslips-title" className={styles.title}>
            Send payslips for {monthLabel(month)}
          </h2>
          <button type="button" className={styles.close} onClick={() => dialogRef.current?.close()} aria-label="Close">
            ×
          </button>
        </div>

        {results ? (
          <>
            <p className={styles.summary}>{state.message}</p>
            <ul className={styles.list}>
              {results.map((r) => (
                <li key={r.userId} className={r.ok ? styles.ok : styles.failed}>
                  <span aria-hidden="true">{r.ok ? "✓" : "✕"}</span>
                  <span className={styles.name}>{r.username}</span>
                  <span className={styles.detail}>{r.ok ? r.email : r.error}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            {!emailReady && (
              <Alert>Email is not set up yet. Add the Brevo key to the backend settings first.</Alert>
            )}
            <p className={styles.summary}>
              Each employee below gets an email with their payslip attached as a PDF.
            </p>
            <ul className={styles.list}>
              {ready.map((r) => (
                <li key={r.user._id}>
                  <span className={styles.name}>{r.user.username}</span>
                  <span className={styles.detail}>
                    {r.user.email}
                    {r.payslip.sentAt && " · already sent once"}
                  </span>
                </li>
              ))}
            </ul>
            {missing.length > 0 && (
              <p className={styles.skipped}>
                Not sent (no saved payslip for this month): {missing.map((r) => r.user.username).join(", ")}
              </p>
            )}
          </>
        )}

        <Alert>{fresh ? state.error : null}</Alert>

        <form action={formAction} className={styles.actions}>
          <input type="hidden" name="month" value={month} />
          <input type="hidden" name="attempt" value={opened} />
          <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
            {results ? "Close" : "Cancel"}
          </Button>
          {!results && (
            <Button type="submit" disabled={pending || !emailReady}>
              {pending ? "Sending…" : `Send ${ready.length} payslip${ready.length === 1 ? "" : "s"}`}
            </Button>
          )}
        </form>
      </dialog>
    </>
  );
}
