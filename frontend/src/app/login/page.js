import AuthCard from "@/components/AuthCard/AuthCard";
import LoginForm from "@/components/LoginForm/LoginForm";
import styles from "./page.module.css";

export const metadata = { title: "Sign in · Mindtree Nursing" };

export default function LoginPage() {
  return (
    <main className={styles.page}>
      <AuthCard title="Sign in" subtitle="Use your account email and password.">
        <LoginForm />
      </AuthCard>
    </main>
  );
}
