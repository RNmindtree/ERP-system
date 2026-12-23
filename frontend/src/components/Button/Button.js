import Link from "next/link";
import styles from "./Button.module.css";

// variant: "primary" (dark) or "secondary" (outlined). Pass href to render a link.
export default function Button({ variant = "primary", href, small = false, className = "", ...props }) {
  const classes = [styles.button, styles[variant], small && styles.small, className]
    .filter(Boolean)
    .join(" ");

  if (href) {
    return <Link href={href} className={classes} {...props} />;
  }
  return <button className={classes} {...props} />;
}
