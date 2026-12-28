import { Suspense } from "react";
import NavBar from "@/components/NavBar/NavBar";
import PaymentForm from "@/components/PaymentForm/PaymentForm";
import PaymentsTable from "@/components/PaymentsTable/PaymentsTable";
import Alert from "@/components/Alert/Alert";
import { getCustomers, getMe, getPayments } from "@/lib/api";
import styles from "./page.module.css";

export const metadata = { title: "Payments · Mindtree Nursing" };

export default function PaymentsPage() {
  return (
    <>
      <NavBar />
      <main className={styles.page}>
        <div className={styles.container}>
          {/* loading payments reads the login cookie, so it streams in behind the boundary */}
          <Suspense
            fallback={
              <>
                <h1 className={styles.title}>Payments</h1>
                <p className={styles.loading}>Loading payments…</p>
              </>
            }
          >
            <PaymentsContent />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function PaymentsContent() {
  const [{ payments, error }, { customers }, { user }] = await Promise.all([getPayments(), getCustomers(), getMe()]);
  const mine = user?.role !== "admin";
  const customerOptions = (customers ?? [])
    .map(({ _id, name, service }) => ({ _id, name, service }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{mine ? "Your payments" : "Payments"}</h1>
          {mine && <p className={styles.scope}>Only the payments you added are shown here.</p>}
        </div>
        <PaymentForm customers={customerOptions} />
      </header>
      {error ? <Alert>{error}</Alert> : <PaymentsTable payments={payments} />}
    </>
  );
}
