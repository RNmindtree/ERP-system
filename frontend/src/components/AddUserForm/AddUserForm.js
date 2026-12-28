"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addUser } from "@/actions/auth";
import FormField from "@/components/FormField/FormField";
import Button from "@/components/Button/Button";
import Alert from "@/components/Alert/Alert";
import styles from "./AddUserForm.module.css";

// "+ Add user" button: creates a login for a colleague. They sign in with this email and password.
export default function AddUserForm() {
  const dialogRef = useRef(null);
  const [state, formAction, pending] = useActionState(addUser, { error: null });
  const [added, setAdded] = useState(null);
  const values = state?.values ?? {};

  // after a save: close the pop-up and show who was added
  useEffect(() => {
    if (state?.success) {
      dialogRef.current?.close();
      setAdded(state.added); // eslint-disable-line react-hooks/set-state-in-effect -- show the result of the save that just finished
    }
  }, [state]);

  function open() {
    setAdded(null);
    dialogRef.current?.showModal();
  }

  return (
    <div className={styles.wrap}>
      <Button onClick={open}>+ Add user</Button>
      {added && (
        <p className={styles.added} role="status">
          Added <strong>{added.username}</strong>{added.role === "admin" ? " as an admin" : ""}. They can now sign in with {added.email} and the password you set.
        </p>
      )}

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="add-user-title">
        <div className={styles.header}>
          <h2 id="add-user-title" className={styles.title}>
            Add user
          </h2>
          <button type="button" className={styles.close} onClick={() => dialogRef.current?.close()} aria-label="Close">
            ×
          </button>
        </div>

        {/* key empties the fields after a save, keeps them after an error */}
        <form action={formAction} className={styles.form} key={state?.savedAt ?? JSON.stringify(values)}>
          <FormField
            label="Username"
            name="username"
            required
            minLength={3}
            maxLength={20}
            autoComplete="off"
            defaultValue={values.username ?? ""}
          />
          <FormField
            label="Email"
            name="email"
            type="email"
            required
            autoComplete="off"
            hint="They sign in with this email."
            defaultValue={values.email ?? ""}
          />
          <FormField
            label="Role"
            name="role"
            as="select"
            defaultValue={values.role ?? "user"}
            hint="Admins see everything, including payroll, users and all payments."
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </FormField>
          <div className={styles.row}>
            <FormField
              label="Password"
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              hint="At least 6 characters."
            />
            <FormField
              label="Confirm password"
              name="confirm"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
            />
          </div>

          <Alert>{state?.error}</Alert>

          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Adding…" : "Add user"}
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
