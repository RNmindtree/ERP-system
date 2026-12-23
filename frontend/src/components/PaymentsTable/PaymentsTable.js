import Link from "next/link";
import { formatAmount, formatFileSize } from "@/lib/payments";
import styles from "./PaymentsTable.module.css";

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// List of payments, newest date first, with the total at the bottom.
// hideCustomer: leave out the customer column (on a customer's own page).
export default function PaymentsTable({ payments, hideCustomer = false }) {
  if (payments.length === 0) {
    return <p className={styles.empty}>No payments yet. Click “New payment” to add the first one.</p>;
  }

  const total = payments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Date</th>
            {!hideCustomer && <th>Customer</th>}
            <th className={styles.right}>Amount</th>
            <th>Note</th>
            <th>Attachment</th>
            <th>Added by</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => (
            <tr key={p._id}>
              <td className={styles.nowrap}>{formatDate(p.date)}</td>
              {!hideCustomer && (
                <td className={styles.name}>
                  {p.customer ? (
                    <Link href={`/customers/${p.customer._id}`} className={styles.customerLink}>
                      {p.customer.name}
                    </Link>
                  ) : p.name ? (
                    // saved before payments were linked to customers
                    <span title="Not linked to a customer">{p.name}</span>
                  ) : (
                    <span className={styles.muted}>Deleted customer</span>
                  )}
                </td>
              )}
              <td className={`${styles.right} ${styles.amount}`}>{formatAmount(p.amount)}</td>
              <td>
                <span className={styles.note} title={p.note}>
                  {p.note || "—"}
                </span>
              </td>
              <td>
                {p.attachment?.storedName ? (
                  <a
                    href={`/api/payments/${p._id}/attachment`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.file}
                    title={p.attachment.originalName}
                  >
                    <span className={styles.fileName}>{p.attachment.originalName}</span>
                    <span className={styles.fileSize}>{formatFileSize(p.attachment.size)}</span>
                  </a>
                ) : (
                  <span className={styles.muted}>—</span>
                )}
              </td>
              <td className={styles.muted}>{p.createdBy?.username ?? "—"}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={hideCustomer ? 1 : 2}>
              {payments.length} payment{payments.length === 1 ? "" : "s"}
            </td>
            <td className={`${styles.right} ${styles.amount}`}>{formatAmount(total)}</td>
            <td colSpan={3} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
