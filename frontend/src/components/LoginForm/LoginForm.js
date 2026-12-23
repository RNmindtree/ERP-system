"use client";

import { useActionState } from "react";
import { login } from "@/actions/auth";
import FormField from "@/components/FormField/FormField";
import Button from "@/components/Button/Button";
import Alert from "@/components/Alert/Alert";
import styles from "./LoginForm.module.css";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, { error: null });

  return (
    <form action={formAction} className={styles.form}>
      <FormField
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
        defaultValue={state?.email ?? ""}
      />
      <FormField
        label="Password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
      />

      <Alert>{state?.error}</Alert>

      <Button type="submit" disabled={pending} className={styles.submit}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>

      <p className={styles.footer}>Don&apos;t have an account?</p>
      <Button href="/register" variant="secondary">
        Create an account
      </Button>
    </form>
  );
}
