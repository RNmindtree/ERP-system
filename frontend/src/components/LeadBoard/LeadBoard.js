"use client";

import Link from "next/link";
import { useCallback, useOptimistic, useState, useTransition } from "react";
import { moveLead } from "@/actions/leads";
import { LEAD_STAGES, STAGE_INFO } from "@/lib/leads";
import LeadColumn from "@/components/LeadColumn/LeadColumn";
import ConvertLeadDialog from "@/components/ConvertLeadDialog/ConvertLeadDialog";
import Alert from "@/components/Alert/Alert";
import styles from "./LeadBoard.module.css";

// One column per stage. Drag a card to change its stage; "Convert" turns it into a customer.
export default function LeadBoard({ leads, convertedCount }) {
  const [query, setQuery] = useState("");
  const [error, setError] = useState(null);
  const [converting, setConverting] = useState(null); // the lead in the convert pop-up
  const [converted, setConverted] = useState(null); // last customer made, for the notice
  const [, startTransition] = useTransition();

  const [board, applyMove] = useOptimistic(leads, (list, { id, stage }) =>
    list.map((l) => (l._id === id ? { ...l, stage } : l))
  );

  function handleMove(id, stage) {
    const lead = board.find((l) => l._id === id);
    if (!lead || lead.stage === stage) return;

    setError(null);
    startTransition(async () => {
      applyMove({ id, stage });
      const result = await moveLead(id, stage);
      if (result?.error) setError(`Could not move ${lead.name} to ${STAGE_INFO[stage].label}: ${result.error}`);
    });
  }

  const handleConverted = useCallback((customer) => {
    setConverting(null);
    setConverted(customer);
  }, []);

  const q = query.trim().toLowerCase();
  const visible = q
    ? board.filter((l) => [l.name, l.phone, l.email, l.note].some((field) => field?.toLowerCase().includes(q)))
    : board;

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, phone, email or note…"
          aria-label="Search leads"
          className={styles.search}
        />
        <span className={styles.total}>
          {q ? `${visible.length} of ${board.length}` : board.length} open lead{board.length === 1 ? "" : "s"}
          {convertedCount > 0 && ` · ${convertedCount} converted`}
        </span>
      </div>

      {converted && (
        <p className={styles.notice} role="status">
          ✓ <strong>{converted.name}</strong> is now a customer under {converted.service}.{" "}
          <Link href={`/customers/${converted._id}`}>View customer →</Link>
          <button type="button" className={styles.dismiss} onClick={() => setConverted(null)} aria-label="Dismiss">
            ×
          </button>
        </p>
      )}

      {error && (
        <div className={styles.alert}>
          <Alert>{error}</Alert>
        </div>
      )}

      <div className={styles.board}>
        {LEAD_STAGES.map((stage) => (
          <LeadColumn
            key={stage}
            stage={stage}
            leads={visible.filter((l) => l.stage === stage)}
            onMove={handleMove}
            onConvert={(lead) => {
              setConverted(null);
              setConverting(lead);
            }}
          />
        ))}
      </div>

      {converting && (
        <ConvertLeadDialog
          key={converting._id}
          lead={converting}
          onClose={() => setConverting(null)}
          onConverted={handleConverted}
        />
      )}
    </div>
  );
}
