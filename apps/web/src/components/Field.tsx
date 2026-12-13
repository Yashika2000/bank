import type { ReactNode } from "react";

// A label, an input (passed as children), and either a hint or an error message.
export function Field(props: { label: string; htmlFor: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={props.htmlFor}>{props.label}</label>
      {props.children}
      {props.error ? (
        <p id={`${props.htmlFor}-error`} className="field-error" role="alert">
          {props.error}
        </p>
      ) : (
        props.hint && <p id={`${props.htmlFor}-hint`} className="field-hint">{props.hint}</p>
      )}
    </div>
  );
}
