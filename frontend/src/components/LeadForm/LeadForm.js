"use client";

import { useActionState, useEffect, useRef } from "react";
import { createLead } from "@/actions/leads";
import { LEAD_STAGES, STAGE_INFO } from "@/lib/leads";
import FormField from "@/components/FormField/FormField";
import Button from "@/components/Button/Button";
import Alert from "@/components/Alert/Alert";
import styles from "./LeadForm.module.css";

// A button that opens the new-lead form in a pop-up.
// icon: show a small "+" (used in each column header) instead of a full button.
export default function LeadForm({ label = "+ New lead", variant = "primary", defaultStage = "NEW", icon = false }) {
  const dialogRef = useRef(null);
  const [state, formAction, pending] = useActionState(createLead, { error: null });
  const values = state?.values ?? { stage: defaultStage };

  useEffect(() => {
    if (state?.success) dialogRef.current?.close();
  }, [state]);

  const open = () => dialogRef.current?.showModal();

  return (
    <>
      {icon ? (
        <button
          type="button"
          className={styles.iconButton}
          onClick={open}
          aria-label={`Add lead to ${STAGE_INFO[defaultStage].label}`}
          title="Add lead"
        >
          +
        </button>
      ) : (
        <Button variant={variant} onClick={open}>
          {label}
        </Button>
      )}

      <dialog ref={dialogRef} className={styles.dialog} aria-label="New lead">
        <div className={styles.header}>
          <h2 className={styles.title}>New lead</h2>
          <button type="button" className={styles.close} onClick={() => dialogRef.current?.close()} aria-label="Close">
            ×
          </button>
        </div>

        {/* key resets the fields: empty after a save, kept as typed after an error */}
        <form action={formAction} className={styles.form} key={state?.savedAt ?? JSON.stringify(values)}>
          <FormField label="Name" name="name" required maxLength={100} defaultValue={values.name ?? ""} />

          <div className={styles.row}>
            <FormField
              label="Phone number"
              name="phone"
              type="tel"
              required
              pattern="\+?[0-9\s\-()]{7,20}"
              title="Digits, spaces, + - ( ) only, 7 to 20 characters"
              defaultValue={values.phone ?? ""}
            />
            <FormField
              label="Email (optional)"
              name="email"
              type="email"
              defaultValue={values.email ?? ""}
            />
          </div>

          <div className={styles.row}>
            <FormField
              label="Expected value (₹)"
              name="value"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0"
              defaultValue={values.value ?? ""}
            />
            <FormField as="select" label="Stage" name="stage" defaultValue={values.stage ?? defaultStage}>
              {LEAD_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {STAGE_INFO[stage].label}
                </option>
              ))}
            </FormField>
          </div>

          <FormField
            as="textarea"
            label="Note"
            name="note"
            maxLength={1000}
            placeholder="Where they came from, what they asked about… (optional)"
            defaultValue={values.note ?? ""}
          />

          <Alert>{state?.error}</Alert>

          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Create lead"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
