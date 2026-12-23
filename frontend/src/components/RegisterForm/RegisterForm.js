"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register } from "@/actions/auth";
import FormField from "@/components/FormField/FormField";
import Button from "@/components/Button/Button";
import Alert from "@/components/Alert/Alert";
import styles from "./RegisterForm.module.css";

export default function RegisterForm() {
  const [state, formAction, pending] = useActionState(register, { error: null });
  const values = state?.values ?? {};

  return (
    <form action={formAction} className={styles.form}>
      <FormField
        label="Username"
        name="username"
        required
        minLength={3}
        maxLength={20}
        autoComplete="username"
        defaultValue={values.username ?? ""}
      />
      <FormField
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
        defaultValue={values.email ?? ""}
      />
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

      <Alert>{state?.error}</Alert>

      <Button type="submit" disabled={pending} className={styles.submit}>
        {pending ? "Creating account…" : "Register"}
      </Button>

      <p className={styles.footer}>
        Already have an account?{" "}
        <Link href="/login" className={styles.link}>
          Sign in
        </Link>
      </p>
    </form>
  );
}
