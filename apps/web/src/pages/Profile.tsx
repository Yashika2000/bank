import { Link, useOutletContext } from "react-router-dom";
import type { MeResponse } from "@bank/shared";
import { BalanceToggle, BalanceValue } from "../components/BalancePrivacy";

export default function Profile() {
  const me = useOutletContext<MeResponse>();
  const initials = me.user.fullName.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("");

  return (
    <>
      <div className="dashboard-heading">
        <div><p className="eyebrow">YOUR SHINRAI ACCOUNT</p><h1>Your profile</h1><p className="muted">Your details and everyday banking preferences.</p></div>
        <Link to="/dashboard" className="btn">Back to dashboard</Link>
      </div>
      <div className="profile-grid">
        <aside className="dashboard-panel profile-overview" aria-label="Profile overview">
          <span className="profile-avatar profile-avatar-large" aria-hidden="true">{initials}</span>
          <h2>{me.user.fullName}</h2><p className="muted">@{me.user.username}</p>
          <span className="demo-badge">Personal demo account</span>
          <dl className="profile-facts">
            <div><dt>Account type</dt><dd>Ordinary deposit</dd></div>
            <div><dt>Branch code</dt><dd>{me.account.branchCode}</dd></div>
            <div><dt>Account number</dt><dd>{me.account.accountNumber}</dd></div>
          </dl>
          <div className="profile-balance"><span className="muted small">Available balance</span><p><BalanceValue yen={me.account.balanceYen} /></p><BalanceToggle /></div>
        </aside>
        <div className="profile-sections">
          <section className="dashboard-panel" aria-labelledby="personal-title">
            <p className="eyebrow">ABOUT YOU</p><h2 id="personal-title">Personal details</h2>
            <p className="section-description muted">Your name and username come from your current account.</p>
            <dl className="profile-facts profile-facts-grid"><div><dt>Full name</dt><dd>{me.user.fullName}</dd></div><div><dt>Username</dt><dd>{me.user.username}</dd></div></dl>
          </section>
          <section className="dashboard-panel" aria-labelledby="contact-title">
            <div className="section-heading"><h2 id="contact-title">Contact details</h2><span className="demo-badge">Sample data</span></div>
            <p className="section-description muted">These placeholder details demonstrate the profile layout.</p>
            <dl className="profile-facts profile-facts-grid">
              <div><dt>Email address</dt><dd>{me.user.username}@example.com</dd></div>
              <div><dt>Phone number</dt><dd>+81 90-0000-0000</dd></div>
              <div><dt>Date of birth</dt><dd>1 January 1995</dd></div>
              <div><dt>Address</dt><dd>Sample address, Chiyoda-ku, Tokyo, Japan</dd></div>
            </dl>
          </section>
          <section className="dashboard-panel" aria-labelledby="preferences-title">
            <p className="eyebrow">MAKE IT YOURS</p><h2 id="preferences-title">Balance privacy</h2>
            <div className="preference-row"><p className="muted">Hide balances across your dashboard, transfers, statements, and profile. Your preference is saved in this browser for this account.</p><BalanceToggle /></div>
          </section>
        </div>
      </div>
    </>
  );
}
