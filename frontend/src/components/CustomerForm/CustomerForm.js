"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCustomer } from "@/actions/customers";
import { CUSTOMER_SERVICES } from "@/lib/customers";
import FormField from "@/components/FormField/FormField";
import Button from "@/components/Button/Button";
import Alert from "@/components/Alert/Alert";
import styles from "./CustomerForm.module.css";

// A button that opens the new-customer form in a pop-up.
// defaultService pre-selects the dropdown (used by the "+ Add customer" button of each kanban column).
export default function CustomerForm({ label = "+ New customer", variant = "primary", defaultService = "" }) {
  const dialogRef = useRef(null);
  const [state, formAction, pending] = useActionState(createCustomer, { error: null });
  const values = state?.values ?? { service: defaultService };

  // close the pop-up after a customer is saved
  useEffect(() => {
    if (state?.success) dialogRef.current?.close();
  }, [state]);

  return (
    <>
      <Button variant={variant} onClick={() => dialogRef.current?.showModal()}>
        {label}
      </Button>

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="new-customer-title">
        <div className={styles.header}>
          <h2 id="new-customer-title" className={styles.title}>
            New customer
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {/* key resets the fields: empty after a save, kept as typed after an error */}
        <form action={formAction} className={styles.form} key={state?.savedAt ?? JSON.stringify(values)}>
          <FormField
            label="Name"
            name="name"
            required
            maxLength={100}
            autoComplete="name"
            defaultValue={values.name ?? ""}
          />

          <div className={styles.row}>
            <FormField
              label="Phone number"
              name="phone"
              type="tel"
              required
              pattern="\+?[0-9\s\-()]{7,20}"
              title="Digits, spaces, + - ( ) only, 7 to 20 characters"
              autoComplete="tel"
              defaultValue={values.phone ?? ""}
            />
            <FormField
              label="Email"
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue={values.email ?? ""}
            />
          </div>

          <FormField as="select" label="Service" name="service" required defaultValue={values.service ?? ""}>
            <option value="" disabled>
              Choose a service…
            </option>
            {CUSTOMER_SERVICES.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </FormField>

          <FormField
            as="textarea"
            label="Note"
            name="note"
            maxLength={1000}
            placeholder="Anything worth remembering about this customer (optional)"
            defaultValue={values.note ?? ""}
          />

          <Alert>{state?.error}</Alert>

          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Create customer"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
