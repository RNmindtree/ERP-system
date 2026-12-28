"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/actions/auth";
import styles from "./NavBar.module.css";

// simple line icons (24x24), drawn with the current text colour
const ICONS = {
  dashboard: "M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z",
  leads: "M3 4h18l-7 9v6l-4 2v-8z",
  customers: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  kanban: "M3 3h18v18H3zM9 3v18M15 3v18",
  payments: "M2 5h20v14H2zM2 10h20M6 15h4",
  messages: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  payroll: "M6 2h9l5 5v15H6zM14 2v6h6M9 13h6M9 17h6",
  users: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M18 6 6 18M6 6l12 12",
};

function Icon({ name }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/leads", label: "Leads", icon: "leads" },
  { href: "/customers", label: "Customers", icon: "customers" },
  { href: "/kanban", label: "Kanban", icon: "kanban" },
  { href: "/payments", label: "Payments", icon: "payments" },
  { href: "/payroll", label: "Payroll", icon: "payroll", adminOnly: true },
  { href: "/messages", label: "Messages", icon: "messages", badge: true },
  { href: "/users", label: "Users", icon: "users", adminOnly: true },
];

// The logged-in user ({ _id, username, email, role }), or null while loading.
// Only decides which links to show: the backend checks the role on every request.
function useMe() {
  const [me, setMe] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.user) setMe(data.user);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return me;
}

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
// admin links stay hidden until we know the user is an admin
function NavLinks({ activePath, onNavigate, isAdmin }) {
  return (
    <ul className={styles.links}>
      {LINKS.filter((link) => !link.adminOnly || isAdmin).map((link) => {
        const active = activePath?.startsWith(link.href);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              className={active ? `${styles.link} ${styles.active}` : styles.link}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
            >
              <Icon name={link.icon} />
              <span className={styles.label}>{link.label}</span>
              {link.badge && <UnreadBadge activePath={activePath} />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveNavLinks(props) {
  return <NavLinks activePath={usePathname()} {...props} />;
}

export default function NavBar() {
  // on phones the links are folded behind a menu button
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const me = useMe();
  const isAdmin = me?.role === "admin";

  return (
    <nav className={open ? `${styles.nav} ${styles.open}` : styles.nav} aria-label="Main">
      <div className={styles.top}>
        <Link href="/dashboard" className={styles.brand} onClick={close}>
          <span className={styles.mark} aria-hidden="true">M</span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>Mindtree</span>
            <span className={styles.brandSub}>Nursing Solution</span>
          </span>
        </Link>
        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "close" : "menu"} />
        </button>
      </div>

      <div className={styles.body}>
        {/* on pages like /customers/<id> the URL is only known at request time:
            show the links without a highlight until it is */}
        <Suspense fallback={<NavLinks activePath={null} onNavigate={close} isAdmin={isAdmin} />}>
          <ActiveNavLinks onNavigate={close} isAdmin={isAdmin} />
        </Suspense>

        <div className={styles.account}>
          {me && (
            <p className={styles.me}>
              <span className={styles.meName}>{me.username}</span>
              <span className={isAdmin ? `${styles.roleTag} ${styles.roleAdmin}` : styles.roleTag}>
                {isAdmin ? "Admin" : "User"}
              </span>
            </p>
          )}
          <form action={logout}>
            <button type="submit" className={styles.link}>
              <Icon name="logout" />
              <span className={styles.label}>Log out</span>
            </button>
          </form>
        </div>
      </div>
    </nav>
  );
}
