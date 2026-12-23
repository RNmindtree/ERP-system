"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createPayment } from "@/actions/payments";
import { ATTACHMENT_ACCEPT, ATTACHMENT_TYPES, MAX_ATTACHMENT_SIZE, formatFileSize } from "@/lib/payments";
import FormField from "@/components/FormField/FormField";
import Button from "@/components/Button/Button";
import Alert from "@/components/Alert/Alert";
import styles from "./PaymentForm.module.css";

function todayLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// "+ New payment" button that opens the form in a pop-up.
// customers: list for the customer dropdown. customer: a fixed customer (on the customer's own page).
export default function PaymentForm({ customers = [], customer = null }) {
  const dialogRef = useRef(null);
  const [state, formAction, pending] = useActionState(createPayment, { error: null });
  const [today, setToday] = useState("");
  const [fileError, setFileError] = useState(null);
  const [fileInfo, setFileInfo] = useState(null);
  const values = state?.values ?? {};

  // close the pop-up after a payment is saved
  useEffect(() => {
    if (state?.success) dialogRef.current?.close();
  }, [state]);

  function open() {
    setToday(todayLocal()); // date field starts on today's date
    setFileError(null);
    setFileInfo(null);
    dialogRef.current?.showModal();
  }

  // check the file as soon as it is picked, before anything is uploaded
  function handleFile(e) {
    const file = e.target.files?.[0];
    setFileError(null);
    setFileInfo(null);
    if (!file) return;
    if (!ATTACHMENT_TYPES.includes(file.type)) {
      setFileError("The attachment must be a PDF, JPG, PNG or WEBP file.");
      e.target.value = "";
    } else if (file.size > MAX_ATTACHMENT_SIZE) {
      setFileError(`The attachment is too large (${formatFileSize(file.size)}, max 5 MB).`);
      e.target.value = "";
    } else {
      setFileInfo(`${file.name} · ${formatFileSize(file.size)}`);
    }
  }

  return (
    <>
      <Button onClick={open}>+ New payment</Button>

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="new-payment-title">
        <div className={styles.header}>
          <h2 id="new-payment-title" className={styles.title}>
            New payment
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
        <form
          action={formAction}
          className={styles.form}
          key={`${state?.savedAt ?? JSON.stringify(values)}-${today}`}
        >
          {customer ? (
            <>
              <input type="hidden" name="customer" value={customer._id} />
              <p className={styles.fixedCustomer}>
                <span className={styles.fixedLabel}>Customer</span>
                {customer.name}
              </p>
            </>
          ) : (
            <FormField
              as="select"
              label="Customer"
              name="customer"
              required
              defaultValue={values.customer ?? ""}
              hint={customers.length === 0 ? "Add a customer first on the Customers page." : undefined}
            >
              <option value="" disabled>
                Choose a customer…
              </option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.service})
                </option>
              ))}
            </FormField>
          )}

          <div className={styles.row}>
            <FormField label="Date" name="date" type="date" required defaultValue={values.date ?? today} />
            <FormField
              label="Amount (₹)"
              name="amount"
              type="number"
              required
              min="0.01"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              defaultValue={values.amount ?? ""}
            />
          </div>

          <FormField
            as="textarea"
            label="Note"
            name="note"
            maxLength={1000}
            placeholder="What the payment is for (optional)"
            defaultValue={values.note ?? ""}
          />

          <FormField
            label="Attachment"
            name="attachment"
            type="file"
            accept={ATTACHMENT_ACCEPT}
            onChange={handleFile}
            hint={fileInfo ?? "Optional · PDF, JPG, PNG or WEBP · max 5 MB"}
          />
          {/* browsers can't refill a file field, so after an error the file must be picked again */}
          {state?.error && (
            <p className={styles.reattach}>If you had chosen a file, please choose it again.</p>
          )}

          <Alert>{fileError ?? state?.error}</Alert>

          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save payment"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
