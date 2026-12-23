"use client";

import { useState } from "react";
import { STAGE_INFO } from "@/lib/leads";
import { formatAmount } from "@/lib/payments";
import LeadCard, { LEAD_DRAG_TYPE } from "@/components/LeadCard/LeadCard";
import LeadForm from "@/components/LeadForm/LeadForm";
import styles from "./LeadColumn.module.css";

// whole rupees in the header ("₹12,500"), like "NEW | ₹0"
const shortAmount = (value) => formatAmount(value).replace(/\.00$/, "");

export default function LeadColumn({ stage, leads, onMove, onConvert }) {
  const [isOver, setIsOver] = useState(false);
  const info = STAGE_INFO[stage];
  const total = leads.reduce((sum, lead) => sum + (lead.value || 0), 0);

  function handleDragOver(e) {
    if (!e.dataTransfer.types.includes(LEAD_DRAG_TYPE)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setIsOver(true);
  }

  function handleDragLeave(e) {
    if (!e.currentTarget.contains(e.relatedTarget)) setIsOver(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsOver(false);
    const id = e.dataTransfer.getData(LEAD_DRAG_TYPE);
    if (id) onMove(id, stage);
  }

  return (
    <section
      className={isOver ? `${styles.column} ${styles.over}` : styles.column}
      style={{ "--accent": info.accent, "--header-bg": info.bg }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label={`${info.label} leads`}
    >
      <header className={styles.header}>
        <span className={styles.dot} />
        <h2 className={styles.title}>
          {info.label} <span className={styles.sep}>|</span> {shortAmount(total)}
        </h2>
        <span className={styles.count}>{leads.length}</span>
        <span className={styles.spacer} />
        <LeadForm icon defaultStage={stage} />
      </header>

      <div className={styles.cards}>
        {leads.length === 0 && <p className={styles.empty}>Drop a lead here</p>}
        {leads.map((lead) => (
          <LeadCard key={lead._id} lead={lead} accent={info.accent} onConvert={onConvert} />
        ))}
      </div>
    </section>
  );
}
