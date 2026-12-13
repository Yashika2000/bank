import { Navigate, Outlet } from "react-router-dom";
import { ApiError } from "../api/client";
import { useMe } from "../hooks/queries";
import { Header } from "./Header";
import { BalancePrivacyProvider } from "./BalancePrivacy";

// Wraps every page that needs a login. No session -> send the user to the login page.
export function ProtectedLayout() {
  const me = useMe();

  if (me.isPending) return <p className="center-message">Loading...</p>;

  if (me.isError) {
    if (me.error instanceof ApiError && me.error.code === "SESSION_EXPIRED") {
      return <Navigate to="/login" replace />;
    }
    return (
      <p className="center-message">
        Something went wrong.{" "}
        <button type="button" className="link-button" onClick={() => void me.refetch()}>
          Try again
        </button>
      </p>
    );
  }

  return (
    <BalancePrivacyProvider key={me.data.user.username} username={me.data.user.username}>
      <Header me={me.data} />
      <main className="page">
        <Outlet context={me.data} />
      </main>
    </BalancePrivacyProvider>
  );
}
