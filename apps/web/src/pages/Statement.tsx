import { useState } from "react";
import { useStatement } from "../hooks/queries";
import { daysAgo } from "../lib/dates";
import { formatDateTime, formatYen } from "../lib/format";
import { BalanceToggle, BalanceValue } from "../components/BalancePrivacy";

const PERIODS = [
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
  { label: "Last year", days: 365 },
];
const PAGE_SIZE = 10;

export default function Statement() {
  const [days, setDays] = useState(30);
  const [page, setPage] = useState(1);
  const statement = useStatement({ from: daysAgo(days), page, pageSize: PAGE_SIZE });
  const data = statement.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <>
      <div className="title-row">
        <h1>Account statement</h1>
        <div className="statement-controls">
          <BalanceToggle />
          <label htmlFor="period" className="visually-hidden">
            Period
          </label>
          <select
            id="period"
            value={days}
            onChange={(e) => {
              setDays(Number(e.target.value));
              setPage(1);
            }}
          >
            {PERIODS.map((p) => (
              <option key={p.days} value={p.days}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {statement.isPending && <p className="muted">Loading...</p>}
      {statement.isError && <p className="muted">Could not load the statement. Please try again.</p>}

      {data && (
        <>
          <div className="table-wrap">
            <table className="statement">
              <caption className="visually-hidden">Deposits and withdrawals, newest first</caption>
              <thead>
                <tr>
                  <th scope="col">Date and time</th>
                  <th scope="col">Description</th>
                  <th scope="col" className="num">Withdrawals</th>
                  <th scope="col" className="num">Deposits</th>
                  <th scope="col" className="num">Balance</th>
                </tr>
              </thead>
              <tbody>
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={5} className="muted">
                      No transactions in this period.
                    </td>
                  </tr>
                )}
                {data.items.map((t) => (
                  <tr key={t.id}>
                    <td>{formatDateTime(t.occurredAt)}</td>
                    <td className="tx-title">{t.description}</td>
                    <td className="num amount-out">{t.withdrawalYen !== null ? formatYen(t.withdrawalYen) : ""}</td>
                    <td className="num amount-in">{t.depositYen !== null ? formatYen(t.depositYen) : ""}</td>
                    <td className="num muted"><BalanceValue yen={t.balanceYen} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pager">
            <span className="muted">
              {data.total === 0 ? "Showing 0 of 0" : `Showing ${(page - 1) * PAGE_SIZE + 1} to ${(page - 1) * PAGE_SIZE + data.items.length} of ${data.total}`}
            </span>
            <div>
              <button type="button" className="btn btn-outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>{" "}
              <button type="button" className="btn btn-outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
