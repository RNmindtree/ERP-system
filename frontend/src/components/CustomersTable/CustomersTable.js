import Link from "next/link";
import { getCustomers, getMe } from "@/lib/api";
import { formatAmount } from "@/lib/payments";
import styles from "./CustomersTable.module.css";

// Server component: reads the login cookie and loads all customers from the backend
export default async function CustomersTable() {
  const [{ customers, error }, { user }] = await Promise.all([getCustomers(), getMe()]);
  // non-admins only see the payments they added, so "Paid" counts only those
  const mine = user?.role !== "admin";

  if (error) {
    return <p className={styles.error}>{error}</p>;
  }

  if (customers.length === 0) {
    return <p className={styles.empty}>No customers yet. Click “New customer” to add the first one.</p>;
  }

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>#</th>
            <th>Name</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Service</th>
            <th className={styles.right} title={mine ? "Only payments you added" : undefined}>
              {mine ? "Paid (yours)" : "Paid"}
            </th>
            <th>Added</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer, i) => (
            <tr key={customer._id} className={styles.row}>
              <td className={styles.index}>{i + 1}</td>
              <td className={styles.name}>
                {/* the link stretches over the whole row, so clicking anywhere opens the customer */}
                <Link href={`/customers/${customer._id}`} className={styles.rowLink}>
                  {customer.name}
                </Link>
              </td>
              <td className={styles.nowrap}>{customer.phone}</td>
              <td>{customer.email}</td>
              <td>
                <span className={styles.badge}>{customer.service}</span>
              </td>
              <td className={styles.right}>
                {customer.paymentCount > 0 ? (
                  <>
                    <span className={styles.amount}>{formatAmount(customer.totalPaid)}</span>
                    <span className={styles.by}>
                      {customer.paymentCount} payment{customer.paymentCount === 1 ? "" : "s"}
                    </span>
                  </>
                ) : (
                  <span className={styles.muted}>—</span>
                )}
              </td>
              <td className={styles.muted}>
                {new Date(customer.createdAt).toLocaleDateString("en-GB")}
                {customer.createdBy?.username && (
                  <span className={styles.by}>by {customer.createdBy.username}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.count}>
        {customers.length} customer{customers.length === 1 ? "" : "s"}
      </p>
    </div>
  );
}
