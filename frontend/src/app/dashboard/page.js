import { Suspense } from "react";
import NavBar from "@/components/NavBar/NavBar";
import StatTile from "@/components/StatTile/StatTile";
import ServiceBreakdown from "@/components/ServiceBreakdown/ServiceBreakdown";
import RecentCustomers from "@/components/RecentCustomers/RecentCustomers";
import Alert from "@/components/Alert/Alert";
import { getCustomerStats } from "@/lib/api";
import styles from "./page.module.css";

export const metadata = { title: "Dashboard · Mindtree Nursing" };

export default function DashboardPage() {
  return (
    <>
      <NavBar />
      <main className={styles.page}>
        <div className={styles.container}>

          {/* the numbers need the login cookie, so they stream in behind the boundary */}
          <Suspense
            fallback={
              <>
                <h1 className={styles.title}>Dashboard</h1>
                <p className={styles.loading}>Loading dashboard…</p>
              </>
            }
          >
            <DashboardContent />
          </Suspense>
        </div>
      </main>
    </>
  );
}

function formatStart(value, withWeekday) {
  return new Date(value).toLocaleDateString("en-GB", {
    ...(withWeekday && { weekday: "short" }),
    day: "numeric",
    month: "short",
  });
}

const countLabel = (n) => `${n} payment${n === 1 ? "" : "s"}`;

async function DashboardContent() {
  const { stats, error } = await getCustomerStats();
  if (error) return <Alert>{error}</Alert>;
  const pay = stats.payments;
  // an admin sees the whole company; everyone else sees the customers and payments they added
  const mine = stats.scope === "mine";

  return (
    <>
      <h1 className={styles.title}>{mine ? "Your dashboard" : "Dashboard"}</h1>
      {mine && <p className={styles.scope}>Customers and payments you added.</p>}

      <h2 className={styles.section}>{mine ? "Your customers" : "Customers"}</h2>
      <div className={styles.tiles}>
        <StatTile
          label="Added this week"
          value={stats.thisWeek}
          previous={stats.lastWeek}
          compareLabel="same time last week"
          hint={`Since ${formatStart(stats.weekStart, true)}`}
        />
        <StatTile
          label="Added this month"
          value={stats.thisMonth}
          previous={stats.lastMonth}
          compareLabel="same time last month"
          hint={`Since ${formatStart(stats.monthStart)}`}
        />
        <StatTile label={mine ? "All your customers" : "Total customers"} value={stats.total} hint={`${stats.today} added today`} />
      </div>

      <h2 className={styles.section}>{mine ? "Payments you added" : "Payments received"}</h2>
      <div className={styles.tiles}>
        <StatTile
          format="amount"
          label="Collected this week"
          value={pay.thisWeek.amount}
          previous={pay.lastWeek.amount}
          compareLabel="same time last week"
          hint={`${countLabel(pay.thisWeek.count)} since ${formatStart(stats.weekStart, true)}`}
        />
        <StatTile
          format="amount"
          label="Collected this month"
          value={pay.thisMonth.amount}
          previous={pay.lastMonth.amount}
          compareLabel="same time last month"
          hint={`${countLabel(pay.thisMonth.count)} since ${formatStart(stats.monthStart)}`}
        />
        <StatTile
          format="amount"
          label="Total collected"
          value={pay.total.amount}
          hint={`${countLabel(pay.total.count)} in all`}
        />
      </div>

      <div className={styles.panels}>
        <ServiceBreakdown counts={stats.byServiceThisMonth} />
        <RecentCustomers customers={stats.recentThisWeek} total={stats.thisWeek} />
      </div>
    </>
  );
}
