
import {
  useState,
  useEffect,
} from "react";

import {
  getCoordinationRequests,
  subscribeToCoordination,
} from "../services/hospitalCoordinationService.js";

export default function useHospitalCoordination() {
  const [requests, setRequests] =
    useState(getCoordinationRequests);

  useEffect(() => {
    function refresh() {
      setRequests(
        getCoordinationRequests()
      );
    }

    const unsubscribe =
      subscribeToCoordination(refresh);

    refresh();

    return unsubscribe;
  }, []);

  return requests;
}
