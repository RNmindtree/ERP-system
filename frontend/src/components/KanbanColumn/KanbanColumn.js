"use client";

import { useState } from "react";
import { SERVICE_COLORS } from "@/lib/customers";
import KanbanCard, { DRAG_TYPE } from "@/components/KanbanCard/KanbanCard";
import CustomerForm from "@/components/CustomerForm/CustomerForm";
import styles from "./KanbanColumn.module.css";

export default function KanbanColumn({ service, customers, onMove }) {
  const [isOver, setIsOver] = useState(false);
  const color = SERVICE_COLORS[service];

  function handleDragOver(e) {
    if (!e.dataTransfer.types.includes(DRAG_TYPE)) return; // ignore text or files dragged in
    e.preventDefault(); // allow dropping here
    e.dataTransfer.dropEffect = "move";
    setIsOver(true);
  }

  function handleDragLeave(e) {
    // only when the pointer really leaves the column, not when it moves onto a card inside it
    if (!e.currentTarget.contains(e.relatedTarget)) setIsOver(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsOver(false);
    const id = e.dataTransfer.getData(DRAG_TYPE);
    if (id) onMove(id, service);
  }

  return (
    <section
      className={isOver ? `${styles.column} ${styles.over}` : styles.column}
      style={{ "--accent": color.accent, "--header-bg": color.bg }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label={`${service} column`}
    >
      <header className={styles.header}>
        <span className={styles.dot} />
        <h2 className={styles.title}>{service}</h2>
        <span className={styles.count}>{customers.length}</span>
      </header>

      <div className={styles.cards}>
        {customers.length === 0 && <p className={styles.empty}>Drop a customer here</p>}
        {customers.map((customer) => (
          <KanbanCard key={customer._id} customer={customer} />
        ))}
      </div>

      <CustomerForm label="+ Add customer" variant="dashed" defaultService={service} />
    </section>
  );
}
