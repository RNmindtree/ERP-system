import styles from "./AuthCard.module.css";

// White card with a title and subtitle, used by the login page
export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className={styles.card}>
      <h1 className={styles.title}>{title}</h1>
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      {children}
    </div>
  );
}
