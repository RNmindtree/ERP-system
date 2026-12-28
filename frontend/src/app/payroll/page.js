import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import NavBar from "@/components/NavBar/NavBar";
import StatTile from "@/components/StatTile/StatTile";
import PayrollTable from "@/components/PayrollTable/PayrollTable";
import SendPayslips from "@/components/SendPayslips/SendPayslips";
import Alert from "@/components/Alert/Alert";
import AdminOnly from "@/components/AdminOnly/AdminOnly";
import { getPayroll } from "@/lib/api";
import { currentMonth, isMonth, monthLabel, shiftMonth } from "@/lib/payroll";
import styles from "./page.module.css";

export const metadata = { title: "Payroll · Mindtree Nursing" };

export default function PayrollPage({ searchParams }) {
  return (
    <>
      <NavBar />
      <main className={styles.page}>
        <div className={styles.container}>
          {/* the month comes from the URL and the data needs the login cookie: both stream in */}
          <Suspense
            fallback={
              <>
                <h1 className={styles.title}>Payroll</h1>
                <p className={styles.loading}>Loading payroll…</p>
              </>
            }
          >
            <AdminOnly>
              <PayrollContent searchParams={searchParams} />
            </AdminOnly>
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function PayrollContent({ searchParams }) {
  const { month: asked } = await searchParams;
  // the default month depends on today's date, so work it out per request (not in the prerendered shell)
  await io();
  const month = isMonth(asked) ? asked : currentMonth();
  const { rows, totals, defaultWorkingDays, emailReady, error } = await getPayroll(month);

  return (
    <>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Payroll</h1>
          <nav className={styles.months} aria-label="Choose month">
            <Link href={`/payroll?month=${shiftMonth(month, -1)}`} className={styles.arrow} aria-label="Previous month">
              ‹
            </Link>
            <span className={styles.month}>{monthLabel(month)}</span>
            <Link href={`/payroll?month=${shiftMonth(month, 1)}`} className={styles.arrow} aria-label="Next month">
              ›
            </Link>
            {month !== currentMonth() && (
              <Link href="/payroll" className={styles.today}>
                This month
              </Link>
            )}
          </nav>
        </div>
        {!error && <SendPayslips month={month} rows={rows} emailReady={emailReady} />}
      </header>

      {error ? (
        <Alert>{error}</Alert>
      ) : (
        <>
          <div className={styles.tiles}>
            <StatTile
              label="Payslips ready"
              value={`${totals.count} of ${rows.length}`}
              hint={`${totals.sent} emailed so far`}
            />
            <StatTile format="amount" label="Gross salary" value={totals.gross} hint="Saved payslips this month" />
            <StatTile format="amount" label="Deductions" value={totals.deductions} hint="PF, ESI, tax and others" />
            <StatTile format="amount" label="Net pay" value={totals.net} hint="Amount to pay out" />
          </div>

          {!emailReady && (
            <p className={styles.notice}>
              Email is not connected yet, so payslips can be prepared and downloaded as PDF but not sent.
            </p>
          )}

          <PayrollTable rows={rows} month={month} defaultWorkingDays={defaultWorkingDays} />
        </>
      )}
    </>
  );
}
