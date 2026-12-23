import { formatAmount, formatFileSize } from "@/lib/payments";
import { STAGE_INFO } from "@/lib/leads";
import styles from "./CustomerTimeline.module.css";

const FIELD_NAMES = { name: "Name", phone: "Phone", email: "Email", service: "Service", note: "Note" };

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

const formatTime = (value) =>
  new Date(value).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });

// payment dates are calendar days stored as UTC midnight
const formatDay = (value) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// [label, value] rows; empty values are left out
const rows = (...pairs) => pairs.filter(([, value]) => value !== undefined && value !== null && value !== "");

// What each event says: a title and its details
function describe(event) {
  const d = event.details ?? {};
  switch (event.type) {
    case "lead":
      return {
        title: "Added as a lead",
        rows: rows(
          ["Name", d.name],
          ["Phone", d.phone],
          ["Email", d.email],
          ["Stage", STAGE_INFO[d.stage]?.label ?? d.stage],
          ["Expected value", d.value > 0 ? formatAmount(d.value) : null],
          ["Note", d.note]
        ),
      };
    case "converted":
      return {
        title: "Converted to customer",
        rows: rows(["Added under", d.service], ["Name", d.name], ["Phone", d.phone], ["Email", d.email], ["Note", d.note]),
      };
    case "created":
      return {
        title: "Customer created",
        rows: rows(["Name", d.name], ["Phone", d.phone], ["Email", d.email], ["Service", d.service], ["Note", d.note]),
      };
    case "updated":
      return {
        title:
          event.changes.length === 1
            ? `${FIELD_NAMES[event.changes[0].field] ?? event.changes[0].field} changed`
            : "Details updated",
        changes: event.changes,
      };
    case "payment": {
      const p = event.payment;
      return {
        title: "Payment added",
        rows: rows(
          ["Amount", formatAmount(p.amount)],
          ["Payment date", formatDay(p.date)],
          ["Note", p.note],
          [
            "Attachment",
            p.attachment && (
              <a href={`/api/payments/${p._id}/attachment`} target="_blank" rel="noopener noreferrer" className={styles.file}>
                📎 {p.attachment.name}
                {p.attachment.size ? ` (${formatFileSize(p.attachment.size)})` : ""}
              </a>
            ),
          ]
        ),
      };
    }
    default:
      return { title: event.type };
  }
}

// Vertical timeline, newest on top
export default function CustomerTimeline({ events, error }) {
  return (
    <section className={styles.card} aria-labelledby="timeline-title">
      <h2 id="timeline-title" className={styles.title}>
        Timeline
      </h2>

      {error ? (
        <p className={styles.empty}>{error}</p>
      ) : events.length === 0 ? (
        <p className={styles.empty}>Nothing yet.</p>
      ) : (
        <ol className={styles.list}>
          {events.map((event, i) => {
            const { title, rows: details, changes } = describe(event);
            return (
              <li key={`${event.type}-${event.at}-${i}`} className={styles.item}>
                <span className={`${styles.marker} ${styles[event.type] ?? ""}`} aria-hidden="true" />
                <div className={styles.body}>
                  <p className={styles.eventTitle}>{title}</p>

                  <p className={styles.when}>
                    <time dateTime={event.at}>
                      {formatDate(event.at)} · <strong>{formatTime(event.at)}</strong>
                    </time>
                  </p>
                  {event.by && <p className={styles.by}>by {event.by}</p>}

                  {details?.length > 0 && (
                    <dl className={styles.details}>
                      {details.map(([label, value]) => (
                        <div key={label} className={styles.detailRow}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {changes && (
                    <dl className={styles.details}>
                      {changes.map((c) => (
                        <div key={c.field} className={styles.detailRow}>
                          <dt>{FIELD_NAMES[c.field] ?? c.field}</dt>
                          <dd>
                            <span className={styles.from}>{c.from || "(empty)"}</span>
                            <span aria-label="changed to"> → </span>
                            <span className={styles.to}>{c.to || "(empty)"}</span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
