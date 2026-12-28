import PayslipForm from "@/components/PayslipForm/PayslipForm";
import { formatAmount } from "@/lib/payments";
import { monthLabel } from "@/lib/payroll";
import styles from "./PayrollTable.module.css";

const sentTime = (date) =>
  new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

function Status({ payslip, draft }) {
  if (payslip?.sentAt) {
    const edited = new Date(payslip.updatedAt) > new Date(payslip.sentAt);
    return (
      <span className={`${styles.status} ${edited ? styles.warn : styles.sent}`}>
        {edited ? "Edited after sending" : `Sent ${sentTime(payslip.sentAt)}`}
      </span>
    );
  }
  if (payslip) return <span className={`${styles.status} ${styles.saved}`}>Saved, not sent</span>;
  if (draft) return <span className={`${styles.status} ${styles.draft}`}>Draft from {monthLabel(draft.fromMonth)}</span>;
  return <span className={`${styles.status} ${styles.none}`}>Not set up</span>;
}

// One row per employee: salary totals for the month, status and the edit / PDF buttons
export default function PayrollTable({ rows, month, defaultWorkingDays }) {
  if (rows.length === 0) {
    return <p className={styles.empty}>No users yet.</p>;
  }

  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Employee</th>
            <th className={styles.num}>Gross</th>
            <th className={styles.num}>Deductions</th>
            <th className={styles.num}>Net pay</th>
            <th>Status</th>
            <th>
              <span className={styles.srOnly}>Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ user, payslip, draft }) => {
            const shown = payslip ?? draft;
            return (
              <tr key={user._id} className={payslip ? undefined : styles.pending}>
                <td>
                  <span className={styles.name}>{user.username}</span>
                  <span className={styles.sub}>
                    {[shown?.designation, user.email].filter(Boolean).join(" · ")}
                  </span>
                </td>
                <td className={styles.num}>{shown ? formatAmount(shown.gross) : "—"}</td>
                <td className={styles.num}>{shown ? formatAmount(shown.totalDeductions) : "—"}</td>
                <td className={`${styles.num} ${styles.net}`}>{shown ? formatAmount(shown.net) : "—"}</td>
                <td>
                  <Status payslip={payslip} draft={draft} />
                </td>
                <td className={styles.actions}>
                  {payslip && (
                    <a className={styles.pdf} href={`/api/payroll/${payslip._id}/pdf`} target="_blank" rel="noopener">
                      PDF
                    </a>
                  )}
                  <PayslipForm
                    user={user}
                    month={month}
                    initial={shown}
                    defaultWorkingDays={defaultWorkingDays}
                    buttonLabel={payslip ? "Edit" : draft ? "Review & save" : "Set up"}
                    buttonVariant={payslip ? "secondary" : "primary"}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
