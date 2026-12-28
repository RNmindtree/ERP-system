import { Suspense } from "react";
import NavBar from "@/components/NavBar/NavBar";
import Messenger from "@/components/Messenger/Messenger";
import Alert from "@/components/Alert/Alert";
import { getMessageContacts } from "@/lib/api";
import styles from "./page.module.css";

export const metadata = { title: "Messages · Mindtree Nursing" };

// /messages, or /messages?with=<userId> to open a conversation
export default function MessagesPage({ searchParams }) {
  return (
    <>
      <NavBar />
      <main className={styles.page}>
        <div className={styles.container}>
          {/* needs the login cookie and the URL, so it streams in behind the boundary */}
          <Suspense fallback={<p className={styles.loading}>Loading messages…</p>}>
            <MessagesContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function MessagesContent({ searchParams }) {
  const [{ with: withId }, { contacts, error }] = await Promise.all([searchParams, getMessageContacts()]);
  if (error) return <Alert>{error}</Alert>;
  return <Messenger initialContacts={contacts} initialWith={typeof withId === "string" ? withId : null} />;
}
