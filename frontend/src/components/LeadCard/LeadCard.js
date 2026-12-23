"use client";

import { useState } from "react";
import { formatAmount } from "@/lib/payments";
import styles from "./LeadCard.module.css";

// data type used while dragging, so columns ignore other things dragged onto them
export const LEAD_DRAG_TYPE = "application/x-lead-id";

function formatDate(value) {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export default function LeadCard({ lead, accent, onConvert }) {
  const [dragging, setDragging] = useState(false);
  const phoneDigits = lead.phone.replace(/\D/g, "");
  const author = lead.createdBy?.username;

  function handleDragStart(e) {
    e.dataTransfer.setData(LEAD_DRAG_TYPE, lead._id);
    e.dataTransfer.effectAllowed = "move";
    setDragging(true);
  }

  return (
    <article
      className={dragging ? `${styles.card} ${styles.dragging}` : styles.card}
      style={{ "--accent": accent }}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={() => setDragging(false)}
    >
      <div className={styles.top}>
        <h3 className={styles.name} title={lead.name}>
          {lead.name}
        </h3>
        <a
          href={`https://wa.me/${phoneDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.whatsapp}
          aria-label={`Open WhatsApp chat with ${lead.name}`}
          title="WhatsApp"
          draggable={false}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              fill="currentColor"
              d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"
            />
          </svg>
        </a>
      </div>

      {lead.value > 0 && <span className={styles.value}>{formatAmount(lead.value)}</span>}

      <ul className={styles.details}>
        <li>
          <span className={styles.icon} aria-hidden="true">☎</span>
          <a href={`tel:${lead.phone}`} className={styles.link} draggable={false}>
            {lead.phone}
          </a>
        </li>
        {lead.email && (
          <li>
            <span className={styles.icon} aria-hidden="true">✉</span>
            <a href={`mailto:${lead.email}`} className={styles.link} title={lead.email} draggable={false}>
              {lead.email}
            </a>
          </li>
        )}
        {lead.note && (
          <li title={lead.note}>
            <span className={styles.icon} aria-hidden="true">✎</span>
            <span className={styles.noteText}>{lead.note}</span>
          </li>
        )}
      </ul>

      <footer className={styles.footer}>
        <span className={styles.meta}>
          <span className={styles.avatar} title={author ? `Added by ${author}` : undefined}>
            {author ? author[0].toUpperCase() : "?"}
          </span>
          {formatDate(lead.createdAt)}
        </span>
        <button type="button" className={styles.convert} onClick={() => onConvert(lead)} draggable={false}>
          Convert →
        </button>
      </footer>
    </article>
  );
}
