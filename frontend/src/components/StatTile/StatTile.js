import { formatAmount } from "@/lib/payments";
import styles from "./StatTile.module.css";

// One headline number. "previous" (optional) adds a change line, e.g. "▲ 3 more than same time last week".
// More is good (customers or money), so up is green and down is red; the arrow and words carry it too.
// format="amount" shows the value and the change as rupees.
export default function StatTile({ label, value, previous, compareLabel, hint, format }) {
  const isAmount = format === "amount";
  const show = (n) => (isAmount ? formatAmount(n) : n.toLocaleString("en-IN"));

  const hasDelta = typeof previous === "number" && typeof value === "number";
  const diff = hasDelta ? Math.round((value - previous) * 100) / 100 : 0;
  const direction = diff > 0 ? "up" : diff < 0 ? "down" : "flat";
  const arrow = { up: "▲", down: "▼", flat: "–" }[direction];
  const words = { up: "more", down: isAmount ? "less" : "fewer", flat: "same as" }[direction];

  return (
    <section className={styles.tile}>
      <h2 className={styles.label}>{label}</h2>
      {/* a number is formatted here; text is shown as given */}
      <p className={styles.value}>{typeof value === "number" ? show(value) : value}</p>

      {hasDelta && (
        <p className={`${styles.delta} ${styles[direction]}`}>
          <span aria-hidden="true">{arrow}</span>{" "}
          {direction === "flat" ? `Same as ${compareLabel}` : `${show(Math.abs(diff))} ${words} than ${compareLabel}`}
        </p>
      )}
      {hint && <p className={styles.hint}>{hint}</p>}
    </section>
  );
}
