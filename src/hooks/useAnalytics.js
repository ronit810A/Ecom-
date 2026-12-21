import { useEffect } from "react";
import { useRemote } from "./useOrders";
export function useAnalytics(path, delay = 0) {
  const state = useRemote(
    path ? "/admin/analytics/" + path : null,
    null,
    delay,
    null,
    true,
  );
  const refresh = state.reload;
  useEffect(() => {
    if (!path) return;
    const visible = () => {
      if (!document.hidden) refresh();
    };
    const events = ["focus", "orders-updated", "reports-refresh"];
    events.forEach((name) => window.addEventListener(name, visible));
    const timer = setInterval(visible, 60000);
    return () => {
      clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, visible));
    };
  }, [path, refresh]);
  return state;
}
