"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/actions/auth";
import Button from "@/components/Button/Button";
import styles from "./NavBar.module.css";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/leads", label: "Leads" },
  { href: "/customers", label: "Customers" },
  { href: "/kanban", label: "Kanban" },
  { href: "/payments", label: "Payments" },
  { href: "/messages", label: "Messages", badge: true },
  { href: "/users", label: "Users" },
];

// Red count of unread messages next to "Messages"; checks every 20 seconds and on every page change
function UnreadBadge({ activePath }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/messages/unread", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setCount(data.count ?? 0);
      } catch {
        // offline or server down: keep the last number
      }
    }
    check();
    const timer = setInterval(check, 20000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activePath]);

  if (count === 0) return null;
  return (
    <span className={styles.badge} aria-label={`${count} unread`}>
      {count > 99 ? "99+" : count}
    </span>
  );
}

// activePath: the current URL, to highlight its link (null while it is not known yet)
function NavLinks({ activePath }) {
  return (
    <div className={styles.links}>
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={activePath?.startsWith(link.href) ? `${styles.link} ${styles.active}` : styles.link}
          aria-current={activePath?.startsWith(link.href) ? "page" : undefined}
        >
          {link.label}
          {link.badge && <UnreadBadge activePath={activePath} />}
        </Link>
      ))}
    </div>
  );
}

function ActiveNavLinks() {
  return <NavLinks activePath={usePathname()} />;
}

export default function NavBar() {
  return (
    <nav className={styles.nav}>
      <div className={styles.inner}>
        <Link href="/dashboard" className={styles.brand}>ERP</Link>
        {/* on pages like /customers/<id> the URL is only known at request time:
            show the links without a highlight until it is */}
        <Suspense fallback={<NavLinks activePath={null} />}>
          <ActiveNavLinks />
        </Suspense>
        <form action={logout} className={styles.logout}>
          <Button type="submit" variant="secondary" small>
            Log out
          </Button>
        </form>
      </div>
    </nav>
  );
}
