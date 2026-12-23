"use client";

import { useOptimistic, useState, useTransition } from "react";
import { moveCustomer } from "@/actions/customers";
import { CUSTOMER_SERVICES } from "@/lib/customers";
import KanbanColumn from "@/components/KanbanColumn/KanbanColumn";
import Alert from "@/components/Alert/Alert";
import styles from "./KanbanBoard.module.css";

// One column per service. Dragging a card to another column changes the customer's service.
export default function KanbanBoard({ customers }) {
  const [query, setQuery] = useState("");
  const [error, setError] = useState(null);
  const [, startTransition] = useTransition();

  // the card moves at once; if saving fails it jumps back by itself
  const [board, applyMove] = useOptimistic(customers, (list, { id, service }) =>
    list.map((c) => (c._id === id ? { ...c, service } : c))
  );

  function handleMove(id, service) {
    const customer = board.find((c) => c._id === id);
    if (!customer || customer.service === service) return;

    setError(null);
    startTransition(async () => {
      applyMove({ id, service });
      const result = await moveCustomer(id, service);
      if (result?.error) setError(`Could not move ${customer.name}: ${result.error}`);
    });
  }

  const q = query.trim().toLowerCase();
  const visible = q
    ? board.filter((c) =>
        [c.name, c.phone, c.email, c.note].some((field) => field?.toLowerCase().includes(q))
      )
    : board;

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, phone, email or note…"
          aria-label="Search customers"
          className={styles.search}
        />
        <span className={styles.total}>
          {q ? `${visible.length} of ${board.length}` : board.length} customer{board.length === 1 ? "" : "s"}
        </span>
      </div>

      {error && (
        <div className={styles.alert}>
          <Alert>{error}</Alert>
        </div>
      )}

      <div className={styles.board}>
        {CUSTOMER_SERVICES.map((service) => (
          <KanbanColumn
            key={service}
            service={service}
            customers={visible.filter((c) => c.service === service)}
            onMove={handleMove}
          />
        ))}
      </div>
    </div>
  );
}
