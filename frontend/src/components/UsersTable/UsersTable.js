import { redirect } from "next/navigation";
import { API_URL, getToken } from "@/lib/auth";
import styles from "./UsersTable.module.css";

// Server component: reads the login cookie and loads all users from the backend
export default async function UsersTable() {
  const token = await getToken();
  if (!token) redirect("/login");

  let res;
  try {
    res = await fetch(`${API_URL}/api/v1/users`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    return <p className={styles.error}>Cannot reach the server. Is the backend running?</p>;
  }

  // Token missing, expired or invalid: send the user back to log in
  if (res.status === 401) redirect("/login");

  if (!res.ok) {
    return <p className={styles.error}>Could not load users (status {res.status}).</p>;
  }

  const { users } = await res.json();

  if (users.length === 0) {
    return <p className={styles.empty}>No users yet.</p>;
  }

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>#</th>
            <th>Username</th>
            <th>Email</th>
            <th>Joined</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user, i) => (
            <tr key={user._id}>
              <td className={styles.index}>{i + 1}</td>
              <td className={styles.username}>{user.username}</td>
              <td>{user.email}</td>
              <td className={styles.date}>
                {new Date(user.createdAt).toLocaleDateString("en-GB")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.count}>
        {users.length} user{users.length === 1 ? "" : "s"}
      </p>
    </div>
  );
}
