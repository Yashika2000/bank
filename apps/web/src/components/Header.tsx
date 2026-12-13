import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { MeResponse } from "@bank/shared";
import { logout, readAllNotifications } from "../api/endpoints";
import { useNotifications } from "../hooks/queries";
import { NotificationNotice } from "./NotificationNotice";

function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const { data, isPending, isError, refetch } = useNotifications();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const unread = data?.unreadCount ?? initialUnread;

  const markAll = useMutation({
    mutationFn: readAllNotifications,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
  });

  // Close on a click outside or on Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="bell-wrap" ref={wrapRef}>
      <button
        type="button"
        className="bell-button"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z" strokeLinejoin="round" />
          <path d="M10 19a2 2 0 0 0 4 0" strokeLinecap="round" />
        </svg>
        {unread > 0 && <span className="bell-badge">{unread}</span>}
      </button>

      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-panel-head">
            <strong>Notifications</strong>
            <button type="button" className="link-button" disabled={unread === 0 || markAll.isPending} onClick={() => markAll.mutate()}>
              Mark all as read
            </button>
          </div>
          {isPending && <p className="muted bell-empty" role="status">Loading notifications…</p>}
          {isError && <p className="bell-empty">Could not load notices. <button className="link-button" onClick={() => void refetch()}>Try again</button></p>}
          {markAll.isError && <p className="bell-empty" role="alert">Could not mark notices as read. Please try again.</p>}
          {data && data.items.length === 0 && <p className="muted bell-empty">No notifications yet</p>}
          <ul className="bell-list">
            {data?.items.map((n) => (
              <li key={n.id} className={n.read ? "" : "unread"}>
                <NotificationNotice notice={n} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Header({ me }: { me: MeResponse }) {
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function onLogout() {
    try {
      await logout();
    } finally {
      qc.clear();
      navigate("/login");
    }
  }

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/dashboard" className="logo" aria-label="Shinrai Bank dashboard">
          <span className="logo-mark" aria-hidden="true" />
          Shinrai <span className="brand-bank">Bank</span>
        </Link>
        <nav aria-label="Main" className="main-nav">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/transfer">Transfer</NavLink>
          <NavLink to="/statement">Statement</NavLink>
        </nav>
        <div className="header-right">
          <NotificationBell initialUnread={me.unreadCount} />
          <NavLink to="/profile" className="profile-link" aria-label={`Your profile, ${me.user.fullName}`}>
            <span className="profile-avatar" aria-hidden="true">{me.user.fullName.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</span>
            <span className="user-name">{me.user.fullName}</span>
          </NavLink>
          <button type="button" className="link-button" onClick={onLogout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
