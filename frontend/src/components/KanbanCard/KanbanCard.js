"use client";

import Link from "next/link";
import { useState } from "react";
import { SERVICE_COLORS } from "@/lib/customers";
import styles from "./KanbanCard.module.css";

// data type used while dragging, so columns ignore other things dragged onto them
export const DRAG_TYPE = "application/x-customer-id";

function formatDate(value) {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export default function KanbanCard({ customer }) {
  const [dragging, setDragging] = useState(false);
  const color = SERVICE_COLORS[customer.service];
  const phoneDigits = customer.phone.replace(/\D/g, "");
  const author = customer.createdBy?.username;

  function handleDragStart(e) {
    e.dataTransfer.setData(DRAG_TYPE, customer._id);
    e.dataTransfer.effectAllowed = "move";
    setDragging(true);
  }

  return (
    <article
      className={dragging ? `${styles.card} ${styles.dragging}` : styles.card}
      style={{ "--accent": color.accent, "--badge-bg": color.bg, "--badge-text": color.text }}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={() => setDragging(false)}
    >
      <div className={styles.top}>
        <h3 className={styles.name} title={customer.name}>
          <Link href={`/customers/${customer._id}`} className={styles.nameLink} draggable={false}>
            {customer.name}
          </Link>
        </h3>
        <a
          href={`https://wa.me/${phoneDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.whatsapp}
          aria-label={`Open WhatsApp chat with ${customer.name}`}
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

      <span className={styles.badge}>{customer.service}</span>

      <ul className={styles.details}>
        <li>
          <span className={styles.icon} aria-hidden="true">☎</span>
          <a href={`tel:${customer.phone}`} className={styles.link} draggable={false}>
            {customer.phone}
          </a>
        </li>
        <li>
          <span className={styles.icon} aria-hidden="true">✉</span>
          <a href={`mailto:${customer.email}`} className={styles.link} title={customer.email} draggable={false}>
            {customer.email}
          </a>
        </li>
        {customer.note && (
          <li className={styles.note} title={customer.note}>
            <span className={styles.icon} aria-hidden="true">✎</span>
            <span className={styles.noteText}>{customer.note}</span>
          </li>
        )}
      </ul>

      <footer className={styles.footer}>
        <span className={styles.avatar} title={author ? `Added by ${author}` : undefined}>
          {author ? author[0].toUpperCase() : "?"}
        </span>
        <span>{formatDate(customer.createdAt)}</span>
      </footer>
    </article>
  );
}
