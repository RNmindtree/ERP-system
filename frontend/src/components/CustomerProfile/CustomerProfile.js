import { SERVICE_COLORS } from "@/lib/customers";
import styles from "./CustomerProfile.module.css";

function formatDate(value) {
  const d = new Date(value);
  const day = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  return `${day}, ${d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true })}`;
}

// The customer's own details, at the top of their page
export default function CustomerProfile({ customer }) {
  const color = SERVICE_COLORS[customer.service];
  const phoneDigits = customer.phone.replace(/\D/g, "");

  return (
    <section className={styles.card} style={{ "--accent": color?.accent }}>
      <div className={styles.heading}>
        <h1 className={styles.name}>{customer.name}</h1>
        <span className={styles.badge} style={{ background: color?.bg, color: color?.text }}>
          {customer.service}
        </span>
      </div>

      <dl className={styles.details}>
        <div>
          <dt>Phone</dt>
          <dd>
            <a href={`tel:${customer.phone}`}>{customer.phone}</a>
            {" · "}
            <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
          </dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${customer.email}`}>{customer.email}</a>
          </dd>
        </div>
        <div>
          <dt>Added</dt>
          <dd>
            {formatDate(customer.createdAt)}
            {customer.createdBy?.username && ` by ${customer.createdBy.username}`}
          </dd>
        </div>
        <div className={styles.wide}>
          <dt>Note</dt>
          <dd className={styles.note}>{customer.note || "—"}</dd>
        </div>
      </dl>
    </section>
  );
}
