import { CUSTOMER_SERVICES } from "@/lib/customers";
import styles from "./ServiceBreakdown.module.css";

// Ranked bars: customers added this month per service, largest first, one colour.
// Every row prints its name and number, so the list itself works as the table view.
export default function ServiceBreakdown({ counts }) {
  const rows = CUSTOMER_SERVICES.map((service, order) => ({ service, count: counts[service] ?? 0, order }))
    .sort((a, b) => b.count - a.count || a.order - b.order);
  const max = Math.max(...rows.map((r) => r.count), 1);
  const total = rows.reduce((sum, r) => sum + r.count, 0);

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>This month by service</h2>
      <p className={styles.subtitle}>New customers added since the 1st</p>

      {total === 0 ? (
        <p className={styles.empty}>No customers added this month yet.</p>
      ) : (
        <ul className={styles.list}>
          {rows.map(({ service, count }) => {
            const share = Math.round((count / total) * 100);
            return (
              <li
                key={service}
                className={styles.row}
                title={`${service}: ${count} customer${count === 1 ? "" : "s"} (${share}% of this month)`}
              >
                <span className={styles.name}>{service}</span>
                <span className={styles.track}>
                  {count > 0 && <span className={styles.bar} style={{ width: `${(count / max) * 100}%` }} />}
                </span>
                <span className={styles.count}>{count}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
