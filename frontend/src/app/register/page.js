import AuthCard from "@/components/AuthCard/AuthCard";
import RegisterForm from "@/components/RegisterForm/RegisterForm";
import styles from "./page.module.css";

export const metadata = { title: "Create account · Mindtree Nursing" };

export default function RegisterPage() {
  return (
    <main className={styles.page}>
      <AuthCard title="Create an account" subtitle="Fill in your details to get started.">
        <RegisterForm />
      </AuthCard>
    </main>
  );
}
