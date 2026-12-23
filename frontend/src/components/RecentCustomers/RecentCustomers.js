import Link from "next/link";
import { SERVICE_COLORS } from "@/lib/customers";
import { formatAmount } from "@/lib/payments";
import styles from "./RecentCustomers.module.css";

function formatDay(value) {
  return new Date(value).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" });
}

// Customers added since Monday, newest first (the backend sends at most 10)
export default function RecentCustomers({ customers, total }) {
  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Added this week</h2>
          <p className={styles.subtitle}>
            {total > customers.length ? `Latest ${customers.length} of ${total}` : "Since Monday, newest first"}
          </p>
        </div>
        <Link href="/kanban" className={styles.link}>
          Open board →
        </Link>
      </div>

      {customers.length === 0 ? (
        <p className={styles.empty}>No customers added this week yet.</p>
      ) : (
        <ul className={styles.list}>
          {customers.map((c) => {
            const color = SERVICE_COLORS[c.service];
            return (
              <li key={c._id} className={styles.item}>
                <div className={styles.who}>
                  <Link href={`/customers/${c._id}`} className={styles.name}>{c.name}</Link>
                  <span className={styles.contact}>{c.phone} · {c.email}</span>
                </div>
                <span className={styles.paid}>
                  {formatAmount(c.totalPaid ?? 0)}
                  <span className={styles.by}>{c.paymentCount ?? 0} payment{c.paymentCount === 1 ? "" : "s"}</span>
                </span>
                <span className={styles.badge} style={{ background: color?.bg, color: color?.text }}>
                  {c.service}
                </span>
                <span className={styles.date}>
                  {formatDay(c.createdAt)}
                  {c.createdBy?.username && <span className={styles.by}>by {c.createdBy.username}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
