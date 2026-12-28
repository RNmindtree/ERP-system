import Alert from "@/components/Alert/Alert";
import { getMe } from "@/lib/api";
import styles from "./AdminOnly.module.css";

// Shows its children only to admins. Render it inside a <Suspense> (it reads the login cookie).
// This only hides the page: the backend refuses the data to non-admins as well.
export default async function AdminOnly({ children }) {
  const { user, error } = await getMe();
  if (error) return <Alert>{error}</Alert>;
  if (user.role !== "admin") {
    return (
      <div className={styles.box}>
        <h2 className={styles.title}>Admins only</h2>
        <p className={styles.text}>This page is only for admins. Ask an admin if you need something from here.</p>
      </div>
    );
  }
  return children;
}
