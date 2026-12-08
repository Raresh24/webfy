import { useCallback } from "react";
import { useNavigate } from "react-router";
import { clearDemoSession, wasDemoSession } from "./demo";

/**
 * Where to go when the API says 401. An expired demo goes back to /try with a note,
 * everyone else signs in again (with a note when it happened mid-session).
 */
export function useOnUnauthorized(): (opts?: { midSession?: boolean }) => void {
  const navigate = useNavigate();
  return useCallback(
    (opts) => {
      if (wasDemoSession()) {
        clearDemoSession();
        navigate("/try", { replace: true, state: { message: "Your demo has ended." } });
      } else {
        navigate("/login", {
          replace: true,
          state: opts?.midSession ? { message: "Your session ended. Please sign in again." } : undefined,
        });
      }
    },
    [navigate],
  );
}
