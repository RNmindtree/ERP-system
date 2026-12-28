import { redirect } from "next/navigation";
import { API_URL, getToken } from "@/lib/auth";
import ChangePasswordForm from "@/components/ChangePasswordForm/ChangePasswordForm";
import RoleSelect from "@/components/RoleSelect/RoleSelect";
import styles from "./UsersTable.module.css";

// the logged-in user's id, read from the token (only to label "you"; the backend checks the token itself)
function myId(token) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).id;
  } catch {
    return null;
  }
}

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
  const me = myId(token);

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
            <th>Role</th>
            <th>Joined</th>
            <th>
              <span className={styles.srOnly}>Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {users.map((user, i) => (
            <tr key={user._id}>
              <td className={styles.index}>{i + 1}</td>
              <td className={styles.username}>
                {user.username}
                {user._id === me && <span className={styles.you}>You</span>}
              </td>
              <td>{user.email}</td>
              <td>
                {user._id === me ? (
                  // you cannot change your own role, so there is always an admin left
                  <span className={styles.role} title="You cannot change your own role">
                    {user.role === "admin" ? "Admin" : "User"}
                  </span>
                ) : (
                  <RoleSelect user={{ _id: user._id, username: user.username, role: user.role ?? "user" }} />
                )}
              </td>
              <td className={styles.date}>
                {new Date(user.createdAt).toLocaleDateString("en-GB")}
              </td>
              <td className={styles.actions}>
                <ChangePasswordForm user={user} isSelf={user._id === me} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.count}>
        {users.length} user{users.length === 1 ? "" : "s"} · {users.filter((u) => u.role === "admin").length} admin
        {users.filter((u) => u.role === "admin").length === 1 ? "" : "s"}
      </p>
    </div>
  );
}
