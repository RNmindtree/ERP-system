import { Suspense } from "react";
import NavBar from "@/components/NavBar/NavBar";
import LeadForm from "@/components/LeadForm/LeadForm";
import LeadBoard from "@/components/LeadBoard/LeadBoard";
import Alert from "@/components/Alert/Alert";
import { getLeads } from "@/lib/api";
import styles from "./page.module.css";

export const metadata = { title: "Leads · Mindtree Nursing" };

export default function LeadsPage() {
  return (
    <>
      <NavBar />
      <main className={styles.page}>
        <header className={styles.header}>
          <h1 className={styles.title}>Leads</h1>
          <LeadForm />
        </header>

        {/* loading leads reads the login cookie, so it streams in behind the boundary */}
        <Suspense fallback={<p className={styles.loading}>Loading leads…</p>}>
          <Board />
        </Suspense>
      </main>
    </>
  );
}

async function Board() {
  const { leads, convertedCount, error } = await getLeads();
  if (error) return <Alert>{error}</Alert>;
  return <LeadBoard leads={leads} convertedCount={convertedCount} />;
}
