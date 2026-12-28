import { Suspense } from "react";
import NavBar from "@/components/NavBar/NavBar";
import CustomerForm from "@/components/CustomerForm/CustomerForm";
import CustomersTable from "@/components/CustomersTable/CustomersTable";
import styles from "./page.module.css";

export const metadata = { title: "Customers · Mindtree Nursing" };

export default function CustomersPage() {
  return (
    <>
      <NavBar />
      <main className={styles.page}>
        <div className={styles.container}>
          <header className={styles.header}>
            <h1 className={styles.title}>Customers</h1>
            <CustomerForm />
          </header>

          {/* CustomersTable reads the login cookie, so it streams in behind the boundary */}
          <Suspense fallback={<p className={styles.loading}>Loading customers…</p>}>
            <CustomersTable />
          </Suspense>
        </div>
      </main>
    </>
  );
}
