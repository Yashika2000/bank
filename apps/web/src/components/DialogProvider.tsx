import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export interface DialogOptions {
  tone: "success" | "error" | "confirm" | "info";
  title: string;
  highlight?: string;
  lines?: string[];
  primaryLabel: string;
  secondaryLabel?: string;
}

type Show = (options: DialogOptions) => Promise<boolean>;
interface Open extends DialogOptions {
  resolve: (primaryClicked: boolean) => void;
}

const DialogContext = createContext<{ show: Show } | null>(null);

export function useDialog(): { show: Show } {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("useDialog must be used inside DialogProvider");
  return ctx;
}

// One dialog for the whole app: confirm, success and error all use it.
// It uses the native <dialog> element, so focus stays inside and Escape closes it.
export function DialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null);
  const openRef = useRef<Open | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const show = useCallback<Show>((options) => {
    return new Promise<boolean>((resolve) => {
      openRef.current?.resolve(false); // replace a dialog that is still open
      const next: Open = { ...options, resolve };
      openRef.current = next;
      setOpen(next);
    });
  }, []);

  const finish = useCallback((primaryClicked: boolean) => {
    const current = openRef.current;
    if (!current) return;
    openRef.current = null;
    setOpen(null);
    current.resolve(primaryClicked);
  }, []);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <DialogContext.Provider value={{ show }}>
      {children}
      <dialog
        ref={dialogRef}
        className="dialog"
        aria-labelledby="dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          finish(false);
        }}
      >
        {open && (
          <div className="dialog-body">
            {open.tone !== "confirm" && (
              <div className={`dialog-icon ${open.tone}`} aria-hidden="true">
                {open.tone === "success" ? "\u2713" : open.tone === "info" ? "i" : "!"}
              </div>
            )}
            <h2 id="dialog-title">{open.title}</h2>
            {open.highlight && <p className="dialog-highlight">{open.highlight}</p>}
            {open.lines?.map((line, i) => (
              <p key={i} className="dialog-line">
                {line}
              </p>
            ))}
            <div className="dialog-actions">
              {open.secondaryLabel && (
                <button type="button" className="btn btn-outline" onClick={() => finish(false)}>
                  {open.secondaryLabel}
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => finish(true)} autoFocus>
                {open.primaryLabel}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </DialogContext.Provider>
  );
}
