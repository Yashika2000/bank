import { Link, useOutletContext } from "react-router-dom";
import type { MeResponse } from "@bank/shared";
import { NotificationNotice } from "../components/NotificationNotice";
import { BalanceToggle, BalanceValue } from "../components/BalancePrivacy";
import { useNotifications, useStatement } from "../hooks/queries";
import { daysAgo } from "../lib/dates";
import { formatDateTime, formatSignedYen } from "../lib/format";

export default function Dashboard() {
  const me = useOutletContext<MeResponse>();
  const recent = useStatement({ from: daysAgo(365), page: 1, pageSize: 5 });
  const notices = useNotifications();

  return (
    <>
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">YOUR EVERYDAY BANKING</p>
          <h1>Welcome back, {me.user.fullName}</h1>
          <p className="muted">Your account, activity, and updates in one place.</p>
        </div>
        <span className="demo-badge">Demo · Practice money only</span>
      </div>
      <div className="dashboard-grid">
        <section className="balance-card" aria-label="Account summary">
          <div className="balance-top"><p className="balance-label">Available balance</p><BalanceToggle /></div>
          <p className="balance-amount"><BalanceValue yen={me.account.balanceYen} /></p>
          <p className="balance-sub">Ordinary deposit account</p>
          <hr />
          <dl className="account-details">
            <div><dt>Account holder</dt><dd>{me.user.fullName}</dd></div>
            <div><dt>Branch</dt><dd>{me.account.branchCode}</dd></div>
            <div><dt>Account number</dt><dd>{me.account.accountNumber}</dd></div>
          </dl>
        </section>
        <section className="dashboard-panel quick-actions" aria-labelledby="actions-title">
          <p className="eyebrow">AT YOUR FINGERTIPS</p>
          <h2 id="actions-title">What would you like to do?</h2>
          <Link to="/transfer" className="action-link">
            <span className="action-icon" aria-hidden="true">↗</span>
            <span><strong>Transfer money</strong><span>Send to another Shinrai account</span></span>
            <span aria-hidden="true">→</span>
          </Link>
          <Link to="/statement" className="action-link">
            <span className="action-icon" aria-hidden="true">≡</span>
            <span><strong>View statement</strong><span>Explore your account activity</span></span>
            <span aria-hidden="true">→</span>
          </Link>
        </section>
        <section className="dashboard-panel activity-panel" aria-labelledby="activity-title">
          <div className="section-heading"><h2 id="activity-title">Recent activity</h2><Link to="/statement">View all <span aria-hidden="true">→</span></Link></div>
          <p className="muted section-description">Your latest five transactions from the past year.</p>
          {recent.isPending && <p className="empty-state" role="status">Loading your activity…</p>}
          {recent.isError && <p className="empty-state">Could not load activity. <button className="link-button" onClick={() => void recent.refetch()}>Try again</button></p>}
          {recent.data?.items.length === 0 && <div className="empty-state"><strong>Your activity starts here</strong><p>Money you send and receive will appear here.</p><Link to="/transfer">Make a transfer →</Link></div>}
          <ul className="tx-list">
            {recent.data?.items.map((t) => (
              <li key={t.id}>
                <span className={`tx-icon ${t.depositYen !== null ? "incoming" : "outgoing"}`} aria-label={t.depositYen !== null ? "Incoming" : "Outgoing"}>{t.depositYen !== null ? "↙" : "↗"}</span>
                <div className="tx-description"><div className="tx-title">{t.description}</div><div className="muted small">{formatDateTime(t.occurredAt)}</div></div>
                <span className={t.depositYen !== null ? "amount-in" : "amount-out"}>{formatSignedYen(t.depositYen ?? t.withdrawalYen ?? 0, t.depositYen !== null ? "in" : "out")}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="dashboard-panel notices-panel" aria-labelledby="notices-title">
          <div className="section-heading"><h2 id="notices-title">Notices</h2><span className="count-badge">{notices.data?.unreadCount ?? me.unreadCount} unread</span></div>
          <p className="muted section-description">Select a notice to read the full update.</p>
          {notices.isPending && <p className="empty-state" role="status">Loading notices…</p>}
          {notices.isError && <p className="empty-state">Could not load notices. <button className="link-button" onClick={() => void notices.refetch()}>Try again</button></p>}
          {notices.data?.items.length === 0 && <p className="empty-state">You’re all caught up. Account updates will appear here.</p>}
          <ul className="dashboard-notices">{notices.data?.items.slice(0, 5).map((n) => <li key={n.id}><NotificationNotice notice={n} /></li>)}</ul>
        </section>
      </div>
    </>
  );
}
