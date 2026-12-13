import type { ReactNode } from "react";

export function AuthCard(props: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <span className="logo-mark" aria-hidden="true" />
        <p className="auth-brand">Shinrai Bank</p>
        <h1>{props.title}</h1>
        <p className="muted">{props.subtitle}</p>
        {props.children}
      </div>
    </main>
  );
}
