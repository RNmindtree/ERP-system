import styles from "./FormField.module.css";

// A label with its input. Any extra props (name, type, required…) go to the input.
// as="select" renders a dropdown (pass <option>s as children), as="textarea" a multi-line box.
export default function FormField({ label, hint, as = "input", children, ...inputProps }) {
  const Control = as;
  const className = [styles.input, as === "textarea" && styles.textarea, as === "select" && styles.select]
    .filter(Boolean)
    .join(" ");

  return (
    <label className={styles.field}>
      {label}
      <Control className={className} {...inputProps}>
        {children}
      </Control>
      {hint && <span className={styles.hint}>{hint}</span>}
    </label>
  );
}
