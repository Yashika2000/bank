import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  accountNumberSchema, branchCodeSchema, DEFAULT_BRANCH_CODE, MAX_TRANSFER_YEN,
  type MeResponse, type TransferInput, type TransferResponse,
} from "@bank/shared";
import { ApiError } from "../api/client";
import { sendTransfer } from "../api/endpoints";
import { useDialog } from "../components/DialogProvider";
import { Field } from "../components/Field";
import { BalanceToggle, BalanceValue, useBalancePrivacy } from "../components/BalancePrivacy";
import { useLookup } from "../hooks/queries";
import { describeError } from "../lib/errorText";
import { formatDateTime, formatYen } from "../lib/format";
import { newIdempotencyKey } from "../lib/idempotency";
import { transferAmountError } from "../lib/transferAmount";

type Review = { key: string; input: TransferInput; holder: string };
type Receipt = TransferResponse & { branch: string; accountNumber: string };

export default function Transfer() {
  const me = useOutletContext<MeResponse>();
  const { show } = useDialog();
  const qc = useQueryClient();
  const { hidden: balancesHidden } = useBalancePrivacy();
  const [branch, setBranch] = useState(DEFAULT_BRANCH_CODE);
  const [number, setNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [sending, setSending] = useState(false);
  const sendLock = useRef(false);
  const branchRef = useRef<HTMLInputElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLHeadingElement>(null);
  const step = receipt ? "complete" : review ? "review" : "details";
  const previousStep = useRef(step);

  useEffect(() => {
    if (previousStep.current !== step) stageRef.current?.focus();
    previousStep.current = step;
  }, [step]);

  const validBranch = branchCodeSchema.safeParse(branch).success;
  const validNumber = accountNumberSchema.safeParse(number).success;
  const lookup = useLookup(branch, number, validBranch && validNumber);
  const selfTransfer = branch === me.account.branchCode && number === me.account.accountNumber;
  const recipient = validBranch && validNumber && lookup.data && !lookup.isError && !selfTransfer ? lookup.data : undefined;
  const branchError = (submitted || branch.length > 0) && !validBranch ? "Enter a 3-digit branch code." : undefined;
  const numberError = (submitted || number.length === 7) && !validNumber ? "Enter a 7-digit account number." : selfTransfer ? "Choose a different account. You cannot send to this account." : undefined;
  const amountError = amount || submitted ? transferAmountError(amount, me.account.balanceYen) : undefined;
  const summaryAmount = review?.input.amountYen ?? (amount && !amountError ? Number(amount) : null);
  const summaryHolder = review?.holder ?? recipient?.holderName;
  const displayedAmount = /^\d+$/.test(amount) && Number.isSafeInteger(Number(amount)) ? new Intl.NumberFormat("en-US").format(Number(amount)) : amount;

  function onReview(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (!validBranch) { branchRef.current?.focus(); return; }
    if (!validNumber || selfTransfer) { numberRef.current?.focus(); return; }
    if (!recipient) { numberRef.current?.focus(); return; }
    if (transferAmountError(amount, me.account.balanceYen)) { amountRef.current?.focus(); return; }
    setReview({ key: newIdempotencyKey(), holder: recipient.holderName, input: { toBranch: branch, toAccountNumber: number, amountYen: Number(amount) } });
  }

  async function onSend(e: FormEvent) {
    e.preventDefault();
    if (!review || sendLock.current) return;
    sendLock.current = true;
    setSending(true);
    try {
      const result = await sendTransfer(review.key, review.input);
      setReceipt({ ...result, branch: review.input.toBranch, accountNumber: review.input.toAccountNumber });
      // A refresh failure must never turn a successful transfer into a failed send.
      await Promise.allSettled([
        qc.invalidateQueries({ queryKey: ["me"] }),
        qc.invalidateQueries({ queryKey: ["statement"] }),
        qc.invalidateQueries({ queryKey: ["notifications"] }),
      ]);
    } catch (err) {
      const d = balancesHidden && err instanceof ApiError && err.code === "INSUFFICIENT_BALANCE"
        ? { title: "Insufficient balance", message: "The transfer exceeds your available balance. Edit the amount and try again." }
        : describeError(err);
      await show({ tone: "error", title: d.title, lines: d.message ? [d.message] : [], primaryLabel: "OK" });
    } finally {
      sendLock.current = false;
      setSending(false);
    }
  }

  function startAgain() {
    setReceipt(null);
    setReview(null);
    setBranch(DEFAULT_BRANCH_CODE);
    setNumber("");
    setAmount("");
    setSubmitted(false);
  }

  return (
    <>
      <div className="dashboard-heading transfer-heading">
        <div><p className="eyebrow">MOVE MONEY WITH CONFIDENCE</p><h1>Transfer money</h1><p className="muted">A few simple steps, with every detail in view.</p></div>
        <span className="demo-badge">Demo · Practice money only</span>
      </div>
      <ol className="transfer-steps" aria-label="Transfer progress">
        {(["details", "review", "complete"] as const).map((s, i) => (
          <li key={s} className={step === s ? "current" : (["details", "review", "complete"].indexOf(step) > i ? "done" : "")} aria-current={step === s ? "step" : undefined}>
            <span aria-hidden="true">{i + 1}</span>{["Details", "Review", "Complete"][i]}
          </li>
        ))}
      </ol>

      {receipt ? (
        <section className="dashboard-panel transfer-receipt" aria-labelledby="receipt-title">
          <div className="receipt-check" aria-hidden="true">✓</div>
          <h2 ref={stageRef} tabIndex={-1} id="receipt-title">Transfer complete</h2>
          <p className="muted">Your money has been sent and the recipient has been notified.</p>
          <p className="receipt-amount">{formatYen(receipt.amountYen)}</p>
          <dl className="transfer-facts">
            <div><dt>Sent to</dt><dd>{receipt.toHolderName}</dd></div>
            <div><dt>Branch / account</dt><dd>{receipt.branch} / {receipt.accountNumber}</dd></div>
            <div><dt>Date and time (JST)</dt><dd>{formatDateTime(receipt.createdAt)}</dd></div>
            <div><dt>Reference number</dt><dd>{receipt.transferId}</dd></div>
            <div><dt>Balance after transfer</dt><dd><BalanceValue yen={receipt.balanceAfterYen} /></dd></div>
          </dl>
          <div className="receipt-actions"><Link to="/statement" className="btn btn-primary">View statement</Link><button type="button" className="btn" onClick={startAgain} disabled={sending}>Make another transfer</button></div>
        </section>
      ) : (
        <form className="transfer-workspace" onSubmit={review ? onSend : onReview} noValidate aria-busy={sending}>
          <div className="dashboard-panel transfer-form-panel">
            <div className="section-heading"><h2 ref={stageRef} tabIndex={-1}>{review ? "Check your transfer details" : "Who are you sending to?"}</h2><span className="step-caption">Step {review ? 2 : 1} of 3</span></div>
            <p className="section-description muted">{review ? "Confirm the recipient and amount before sending." : "Enter the recipient’s Shinrai Bank account details."}</p>
            <fieldset disabled={!!review || sending} className="transfer-fields">
              <legend className="visually-hidden">Recipient and transfer amount</legend>
              <h3 className="transfer-section-title"><span aria-hidden="true">01</span> Recipient account</h3>
              <div className="recipient-fields">
                <Field label="Branch code" htmlFor="branch" error={branchError}>
                  <input ref={branchRef} id="branch" inputMode="numeric" maxLength={3} value={branch} aria-invalid={!!branchError} aria-describedby={branchError ? "branch-error" : undefined} onChange={(e) => setBranch(e.target.value.trim())} placeholder="001" />
                </Field>
                <Field label="Account number" htmlFor="number" error={numberError}>
                  <input ref={numberRef} id="number" inputMode="numeric" maxLength={7} value={number} aria-invalid={!!numberError} aria-describedby={numberError ? "number-error" : undefined} onChange={(e) => setNumber(e.target.value.trim())} placeholder="7-digit account number" />
                </Field>
              </div>
              <div className={`recipient-result ${recipient ? "verified" : lookup.isError && validBranch && validNumber ? "failed" : ""}`} role="status">
                <span className="recipient-symbol" aria-hidden="true">{recipient ? "✓" : "↗"}</span>
                <div>
                  {recipient ? <><span className="eyebrow">ACCOUNT FOUND</span><strong>{recipient.holderName}</strong><p>Check that this is the person you intend to pay.</p></> : selfTransfer ? <><strong>This is your account</strong><p>Enter the details of a different recipient.</p></> : validBranch && validNumber && lookup.isPending ? <><strong>Checking recipient…</strong><p>Please wait while we look up the account.</p></> : validBranch && validNumber && lookup.isError ? <><strong>Could not verify recipient</strong><p>{lookup.error instanceof ApiError ? lookup.error.message : "Check the details or try again."}</p></> : <><strong>{submitted ? "Enter a valid recipient to continue" : "Your recipient will appear here"}</strong><p>We’ll look up the name when the account details are complete.</p></>}
                </div>
              </div>
              {lookup.isError && validBranch && validNumber && <button type="button" className="link-button lookup-retry" onClick={() => void lookup.refetch()}>Check account again</button>}
              <div className="transfer-amount-section">
                <h3 className="transfer-section-title"><span aria-hidden="true">02</span> Transfer amount</h3>
                <label htmlFor="amount" className="amount-label">Amount in Japanese yen</label>
                <div className={`amount-input-wrap ${amountError ? "has-error" : ""}`}><span aria-hidden="true">¥</span><input ref={amountRef} id="amount" inputMode="numeric" value={displayedAmount} maxLength={15} onChange={(e) => setAmount(e.target.value.replace(/,/g, "").trim())} placeholder="0" aria-invalid={!!amountError} aria-describedby="amount-feedback" /></div>
                <p id="amount-feedback" className={amountError ? "field-error" : "field-hint"} aria-live="polite">{amountError ?? `Whole yen only · Maximum ${formatYen(MAX_TRANSFER_YEN)} per transfer`}</p>
              </div>
            </fieldset>
          </div>

          <aside className="transfer-sidebar" aria-label="Transfer summary">
            <section className="transfer-source">
              <div className="balance-top"><p className="eyebrow">FROM YOUR ACCOUNT</p><BalanceToggle /></div><h2>Ordinary deposit account</h2>
              <p className="source-account">{me.account.branchCode} / {me.account.accountNumber}</p>
              <span className="balance-label">Available balance</span><p className="source-balance"><BalanceValue yen={me.account.balanceYen} /></p>
            </section>
            <section className="dashboard-panel transfer-summary" aria-labelledby="summary-title">
              <h2 id="summary-title">{review ? "Ready to send?" : "Transfer summary"}</h2>
              <dl className="transfer-facts">
                <div><dt>Recipient</dt><dd>{summaryHolder ?? "Not selected yet"}</dd></div>
                {summaryHolder && <div><dt>Branch / account</dt><dd>{review?.input.toBranch ?? branch} / {review?.input.toAccountNumber ?? number}</dd></div>}
                <div><dt>Transfer amount</dt><dd>{summaryAmount === null ? "—" : formatYen(summaryAmount)}</dd></div>
                <div className="summary-total"><dt>Estimated balance after</dt><dd>{summaryAmount === null || summaryAmount > me.account.balanceYen ? "—" : <BalanceValue yen={me.account.balanceYen - summaryAmount} />}</dd></div>
              </dl>
              <p className="transfer-guidance">{review ? "Sending will move the amount shown above. Check the recipient’s name and account number carefully." : "You’ll review these details before any money is sent."}</p>
              <button type="submit" className="btn btn-primary btn-block" disabled={sending || (!review && validBranch && validNumber && lookup.isPending)}>{sending ? "Sending transfer…" : review ? `Send ${formatYen(review.input.amountYen)}` : "Review transfer"}</button>
              {review && <button type="button" className="btn btn-block edit-transfer" onClick={() => { setReview(null); setSubmitted(false); }} disabled={sending}>Edit details</button>}
              <p className="transfer-footnote">Transfers use practice money only.</p>
            </section>
          </aside>
        </form>
      )}
    </>
  );
}
