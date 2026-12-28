import { Suspense } from "react";
import NavBar from "@/components/NavBar/NavBar";
import CustomerForm from "@/components/CustomerForm/CustomerForm";
import KanbanBoard from "@/components/KanbanBoard/KanbanBoard";
import Alert from "@/components/Alert/Alert";
import { getCustomers } from "@/lib/api";
import styles from "./page.module.css";

export const metadata = { title: "Kanban · Mindtree Nursing" };

export default function KanbanPage() {
  return (
    <>
      <NavBar />
      <main className={styles.page}>
        <header className={styles.header}>
          <h1 className={styles.title}>Kanban</h1>
          <CustomerForm />
        </header>

        {/* loading customers reads the login cookie, so it streams in behind the boundary */}
        <Suspense fallback={<p className={styles.loading}>Loading board…</p>}>
          <Board />
        </Suspense>
      </main>
    </>
  );
}

async function Board() {
  const { customers, error } = await getCustomers();
  if (error) return <Alert>{error}</Alert>;
  return <KanbanBoard customers={customers} />;
}
