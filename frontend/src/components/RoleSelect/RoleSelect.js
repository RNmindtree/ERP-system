"use client";

import { startTransition, useActionState, useState } from "react";
import { setRole } from "@/actions/auth";
import styles from "./RoleSelect.module.css";

// Users page (admins): Admin / User dropdown for one user. Saves as soon as it is changed.
// No <form> on purpose: React resets a form after its action, which would show the old choice again.
export default function RoleSelect({ user }) {
  const [state, saveRole, pending] = useActionState(setRole, { error: null });
  const [chosen, setChosen] = useState(user.role);
  const role = user.role ?? "user";
  const shown = pending ? chosen : role;

  function change(event) {
    const next = event.target.value;
    const question =
      next === "admin"
        ? `Make ${user.username} an admin? They will see payroll, all users and every payment.`
        : `Make ${user.username} a normal user? They will only see their own payments and dashboard.`;
    if (!window.confirm(question)) return; // the dropdown keeps showing the saved role

    setChosen(next);
    const formData = new FormData();
    formData.set("userId", user._id);
    formData.set("role", next);
    startTransition(() => saveRole(formData));
  }

  return (
    <div className={styles.form}>
      <select
        className={`${styles.select} ${shown === "admin" ? styles.admin : ""}`}
        value={shown}
        onChange={change}
        disabled={pending}
        aria-label={`Role of ${user.username}`}
      >
        <option value="user">User</option>
        <option value="admin">Admin</option>
      </select>
      {!pending && state?.error && (
        <span className={styles.error} role="alert">
          {state.error}
        </span>
      )}
    </div>
  );
}
