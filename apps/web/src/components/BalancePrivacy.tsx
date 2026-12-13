import { createContext, useContext, useState, type ReactNode } from "react";
import { formatYen } from "../lib/format";

const BalanceContext = createContext<{ hidden: boolean; toggle: () => void } | null>(null);

export function BalancePrivacyProvider({ username, children }: { username: string; children: ReactNode }) {
  const storageKey = `shinrai.balance-hidden.${username}`;
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(storageKey) === "true"; } catch { return false; }
  });

  function toggle() {
    setHidden((previous) => {
      const next = !previous;
      try { localStorage.setItem(storageKey, String(next)); } catch { /* Keep the control working when storage is unavailable. */ }
      return next;
    });
  }

  return <BalanceContext.Provider value={{ hidden, toggle }}>{children}</BalanceContext.Provider>;
}

export function useBalancePrivacy() {
  const context = useContext(BalanceContext);
  if (!context) throw new Error("Balance privacy requires BalancePrivacyProvider");
  return context;
}

export function BalanceValue({ yen }: { yen: number }) {
  const { hidden } = useBalancePrivacy();
  return hidden ? <span className="hidden-balance"><span className="visually-hidden">Balance hidden</span><span aria-hidden="true">••••••</span></span> : <>{formatYen(yen)}</>;
}

export function BalanceToggle() {
  const { hidden, toggle } = useBalancePrivacy();
  return (
    <button type="button" className="balance-toggle" aria-pressed={hidden} aria-label={hidden ? "Show balances" : "Hide balances"} onClick={toggle}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
        {hidden && <path d="m3 3 18 18" />}
      </svg>
      <span>{hidden ? "Show balances" : "Hide balances"}</span>
    </button>
  );
}
