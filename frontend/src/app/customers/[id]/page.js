import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import NavBar from "@/components/NavBar/NavBar";
import CustomerProfile from "@/components/CustomerProfile/CustomerProfile";
import StatTile from "@/components/StatTile/StatTile";
import PaymentForm from "@/components/PaymentForm/PaymentForm";
import PaymentsTable from "@/components/PaymentsTable/PaymentsTable";
import CustomerTimeline from "@/components/CustomerTimeline/CustomerTimeline";
import Alert from "@/components/Alert/Alert";
import { getCustomer, getCustomerTimeline, getMe, getPayments } from "@/lib/api";
import { formatAmount } from "@/lib/payments";
import styles from "./page.module.css";

export const metadata = { title: "Customer · Mindtree Nursing" };

// /customers/<id>: one customer with all their payments, and a timeline of what happened on the right
export default function CustomerPage({ params }) {
  return (
    <>
      <NavBar />
      <main className={styles.page}>
        <div className={styles.container}>
          <Link href="/customers" className={styles.back}>
            ← Back to customers
          </Link>

          {/* the customer id and the data are only known at request time, so they stream in */}
          <Suspense
            fallback={<p className={styles.loading}>Loading customer…</p>}
          >
            <CustomerContent params={params} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function CustomerContent({ params }) {
  const { id } = await params;
  const [customerResult, paymentsResult, timelineResult, { user }] = await Promise.all([
    getCustomer(id),
    getPayments(id),
    getCustomerTimeline(id),
    getMe(),
  ]);
  // non-admins only see the payments they added themselves
  const mine = user?.role !== "admin";

  if (customerResult.notFound) notFound();
  if (customerResult.error) return <Alert>{customerResult.error}</Alert>;

  const { customer } = customerResult;
  const payments = paymentsResult.payments ?? [];
  const lastPayment = payments[0]; // newest date first

  return (
    <div className={styles.layout}>
      <div className={styles.main}>
        <CustomerProfile customer={customer} />

        <div className={styles.tiles}>
          <StatTile
            label={mine ? "Paid (your entries)" : "Total paid"}
            value={formatAmount(customer.totalPaid)}
          />
          <StatTile label={mine ? "Payments you added" : "Payments"} value={customer.paymentCount} />
          <StatTile
            label="Last payment"
            value={lastPayment ? formatAmount(lastPayment.amount) : "—"}
            hint={
              lastPayment
                ? new Date(lastPayment.date).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "No payments yet"
            }
          />
        </div>

        <section>
          <header className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>{mine ? "Payments you added" : "Payments"}</h2>
            <PaymentForm
              customer={{ _id: customer._id, name: customer.name }}
            />
          </header>
          {paymentsResult.error ? (
            <Alert>{paymentsResult.error}</Alert>
          ) : (
            <PaymentsTable payments={payments} hideCustomer />
          )}
        </section>
      </div>

      <aside className={styles.side}>
        <CustomerTimeline
          events={timelineResult.events ?? []}
          error={timelineResult.error}
        />
      </aside>
    </div>
  );
}
