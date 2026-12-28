"use client";

import { useActionState, useRef, useState } from "react";
import { changePassword } from "@/actions/auth";
import FormField from "@/components/FormField/FormField";
import Button from "@/components/Button/Button";
import Alert from "@/components/Alert/Alert";
import styles from "./ChangePasswordForm.module.css";

// "Change password" button for one user. Your own account also asks for the current password.
// trigger / triggerClassName: optional content and class for your own button instead of the default one.
export default function ChangePasswordForm({ user, isSelf, trigger, triggerClassName }) {
  const dialogRef = useRef(null);
  const [state, formAction, pending] = useActionState(changePassword, { error: null });
  // the form is new each time the pop-up opens, so old messages and typed passwords are cleared
  const [opened, setOpened] = useState(0);
  const [shownFor, setShownFor] = useState(null);
  const done = state?.success && shownFor === opened;

  function open() {
    setOpened((n) => n + 1);
    dialogRef.current?.showModal();
  }

  return (
    <>
      {trigger ? (
        <button type="button" className={triggerClassName} onClick={open}>
          {trigger}
        </button>
      ) : (
        <Button variant="secondary" small onClick={open}>
          Change password
        </Button>
      )}

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby={`pw-${user._id}`}>
        <div className={styles.header}>
          <div>
            <h2 id={`pw-${user._id}`} className={styles.title}>
              Change password
            </h2>
            <p className={styles.subtitle}>
              {isSelf ? "Your account" : user.username} · {user.email}
            </p>
          </div>
          <button type="button" className={styles.close} onClick={() => dialogRef.current?.close()} aria-label="Close">
            ×
          </button>
        </div>

        {done ? (
          <>
            <p className={styles.success} role="status">
              {state.message}.{" "}
              {isSelf ? "Use the new password next time you sign in." : "Tell them the new password privately."}
            </p>
            <div className={styles.actions}>
              <Button onClick={() => dialogRef.current?.close()}>Done</Button>
            </div>
          </>
        ) : (
          <form
            key={opened}
            action={(formData) => {
              setShownFor(opened);
              return formAction(formData);
            }}
            className={styles.form}
          >
            <input type="hidden" name="userId" value={user._id} />
            <input type="hidden" name="isSelf" value={isSelf ? "1" : "0"} />

            {isSelf ? (
              <FormField
                label="Current password"
                name="currentPassword"
                type="password"
                required
                autoComplete="current-password"
              />
            ) : (
              <p className={styles.note}>
                This sets a new password for {user.username}. Their old password stops working.
              </p>
            )}
            <FormField
              label="New password"
              name="newPassword"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              hint="At least 6 characters."
            />
            <FormField
              label="Confirm new password"
              name="confirm"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
            />

            <Alert>{shownFor === opened ? state?.error : null}</Alert>

            <div className={styles.actions}>
              <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Change password"}
              </Button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
