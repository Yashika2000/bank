import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { NotificationItem } from "@bank/shared";
import { formatDateTime, timeAgo } from "../lib/format";
import { useDialog } from "./DialogProvider";
import { setNotificationRead } from "../api/endpoints";

const TITLES = { MONEY_RECEIVED: "Money received", ACCOUNT_OPENED: "Account opened" } as const;

export function NotificationNotice({ notice }: { notice: NotificationItem }) {
  const { show } = useDialog();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const markUnread = useMutation({
    mutationFn: () => setNotificationRead(notice.id, false),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
  });

  async function openNotice() {
    let updateFailed = false;
    try { await markUnread.mutateAsync(); } catch { updateFailed = true; }
    const viewActivity = await show({
      tone: "info",
      title: TITLES[notice.type],
      lines: [notice.message, formatDateTime(notice.createdAt), ...(updateFailed ? ["Could not mark this notice as unread. Close and open it again to retry."] : [])],
      primaryLabel: "View statement",
      secondaryLabel: "Close",
    });
    if (viewActivity) navigate("/statement");
  }

  return (
    <button type="button" className="notice-button" onClick={() => void openNotice()} disabled={markUnread.isPending} aria-busy={markUnread.isPending}>
      <span className={`notice-dot ${notice.read ? "is-read" : ""}`} aria-label={notice.read ? "Read" : "Unread"} />
      <span className="notice-content">
        <span className="bell-title">{TITLES[notice.type]}</span>
        <span className="notice-message">{notice.message}</span>
        <span className="muted small">{timeAgo(notice.createdAt)}</span>
      </span>
      <span className="notice-chevron" aria-hidden="true">›</span>
    </button>
  );
}
