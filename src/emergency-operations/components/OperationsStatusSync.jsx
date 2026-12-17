
import { useEffect, useRef } from "react";

import {
  getActiveEmergency,
} from "../services/operationsService.js";

export default function OperationsStatusSync({
  emergency,
  onRefresh,
}) {
  const refreshRef = useRef(onRefresh);

  useEffect(() => {
    refreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (!emergency?.id) return;

    const timer = setInterval(() => {
      const latest = getActiveEmergency();

      if (
        latest?.id !== emergency.id ||
        latest?.status !== emergency.status ||
        latest?.updatedAt !== emergency.updatedAt
      ) {
        refreshRef.current();
      }
    }, 1000);

    return () => clearInterval(timer);

  }, [
    emergency?.id,
    emergency?.status,
    emergency?.updatedAt,
  ]);

  return null;
}
