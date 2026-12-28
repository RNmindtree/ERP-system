import { Suspense } from "react";
import NavBar from "@/components/NavBar/NavBar";
import UsersTable from "@/components/UsersTable/UsersTable";
import AddUserForm from "@/components/AddUserForm/AddUserForm";
import styles from "./page.module.css";

export const metadata = { title: "All users · Mindtree Nursing" };

export default function UsersPage() {
  return (
    <>
      <NavBar />
      <main className={styles.page}>
        <div className={styles.container}>
          <header className={styles.header}>
            <h1 className={styles.title}>All users</h1>
            <AddUserForm />
          </header>

          {/* UsersTable reads the login cookie, so it streams in behind the boundary */}
          <Suspense fallback={<p className={styles.loading}>Loading users…</p>}>
            <UsersTable />
          </Suspense>
        </div>
      </main>
    </>
  );
}
