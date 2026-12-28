import { Suspense } from "react";
import NavBar from "@/components/NavBar/NavBar";
import UsersTable from "@/components/UsersTable/UsersTable";
import AddUserForm from "@/components/AddUserForm/AddUserForm";
import AdminOnly from "@/components/AdminOnly/AdminOnly";
import styles from "./page.module.css";

export const metadata = { title: "All users · Mindtree Nursing" };

export default function UsersPage() {
  return (
    <>
      <NavBar />
      <main className={styles.page}>
        <div className={styles.container}>
          {/* who you are and the users both need the login cookie, so they stream in behind the boundary */}
          <Suspense
            fallback={
              <>
                <h1 className={styles.title}>All users</h1>
                <p className={styles.loading}>Loading users…</p>
              </>
            }
          >
            <AdminOnly>
              <header className={styles.header}>
                <h1 className={styles.title}>All users</h1>
                <AddUserForm />
              </header>
              <UsersTable />
            </AdminOnly>
          </Suspense>
        </div>
      </main>
    </>
  );
}
