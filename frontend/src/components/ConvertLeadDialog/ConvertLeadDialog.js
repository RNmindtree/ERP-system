"use client";

import { useActionState, useEffect, useRef } from "react";
import { convertLead } from "@/actions/leads";
import { CUSTOMER_SERVICES, SERVICE_COLORS } from "@/lib/customers";
import FormField from "@/components/FormField/FormField";
import Button from "@/components/Button/Button";
import Alert from "@/components/Alert/Alert";
import styles from "./ConvertLeadDialog.module.css";

// Pop-up asking which service the converted customer goes under.
// The board renders it with key={lead._id}, so every lead starts with a fresh form.
export default function ConvertLeadDialog({ lead, onClose, onConverted }) {
  const dialogRef = useRef(null);
  const [state, formAction, pending] = useActionState(convertLead, { error: null });
  const values = state?.values ?? { email: lead.email };

  // open as soon as it is shown
  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  useEffect(() => {
    if (state?.success) onConverted(state.customer);
  }, [state, onConverted]);

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-label={`Convert ${lead.name}`} onClose={onClose}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Convert to customer</h2>
          <p className={styles.subtitle}>
            <strong>{lead.name}</strong> · {lead.phone}
          </p>
        </div>
        <button type="button" className={styles.close} onClick={() => dialogRef.current?.close()} aria-label="Close">
          ×
        </button>
      </div>

      <form action={formAction} className={styles.form}>
        <input type="hidden" name="id" value={lead._id} />

        <fieldset className={styles.services}>
          <legend className={styles.legend}>Where should this customer be added?</legend>
          <div className={styles.grid}>
            {CUSTOMER_SERVICES.map((service) => {
              const color = SERVICE_COLORS[service];
              return (
                <label
                  key={service}
                  className={styles.option}
                  style={{ "--accent": color.accent, "--option-bg": color.bg, "--option-text": color.text }}
                >
                  <input
                    type="radio"
                    name="service"
                    value={service}
                    required
                    defaultChecked={values.service === service}
                    className={styles.radio}
                  />
                  <span className={styles.dot} aria-hidden="true" />
                  {service}
                </label>
              );
            })}
          </div>
        </fieldset>

        <FormField
          label="Email"
          name="email"
          type="email"
          required
          hint={lead.email ? undefined : "This lead has no email yet — a customer needs one."}
          defaultValue={values.email ?? ""}
        />

        <Alert>{state?.error}</Alert>

        <div className={styles.actions}>
          <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Converting…" : "Convert"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
