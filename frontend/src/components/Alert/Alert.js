import styles from "./Alert.module.css";

export default function Alert({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className={styles.alert}>
      {children}
    </p>
  );
}
