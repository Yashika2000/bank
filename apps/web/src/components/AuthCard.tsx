import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function AuthCard(props: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-home"><span className="logo-mark" aria-hidden="true" /><span className="auth-brand">Shinrai Bank</span></Link>
        <h1>{props.title}</h1>
        <p className="muted">{props.subtitle}</p>
        {props.children}
        <p className="auth-demo-note">Demo banking · Practice money only</p>
      </div>
    </main>
  );
}
