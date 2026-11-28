"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Report } from "./data/data";
import {
  apiFetch,
  AuthenticationError,
  clearAdminSession,
  getApiError,
  readAdminSession,
} from "./auth";

// Loads and updates reports, and sends signed-out users to the login page
export function useReports() {
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    async function loadReports() {
      if (!readAdminSession()) {
        router.replace("/login");
        return;
      }

      try {
        const response = await apiFetch("/reports");
        if (response.status === 401 || response.status === 403) {
          clearAdminSession();
          router.replace("/login");
          return;
        }
        if (!response.ok) throw new Error(await getApiError(response));

        const loadedReports = (await response.json()) as Report[];
        if (isCurrent) setReports(loadedReports);
      } catch (error) {
        if (error instanceof AuthenticationError) {
          clearAdminSession();
          router.replace("/login");
        } else if (isCurrent) {
          setErrorMessage(
            error instanceof Error ? error.message : "Could not load reports"
          );
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    }

    void loadReports();
    return () => {
      isCurrent = false;
    };
  }, [router]);

  async function updateReport(report: Report, changes: Partial<Report>): Promise<boolean> {
    const updatedValues = {
      corrected: changes.corrected === undefined ? report.corrected : changes.corrected,
      status: changes.status ?? report.status,
    };

    try {
      const response = await apiFetch(`/reports/${report.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedValues),
      });
      if (response.status === 401 || response.status === 403) {
        clearAdminSession();
        router.replace("/login");
          return false;
      }
      if (!response.ok) throw new Error(await getApiError(response));

      const updatedReport = (await response.json()) as Report;
      setReports((current) =>
        current.map((r) => (r.id === updatedReport.id ? updatedReport : r))
      );
      setErrorMessage(null);
      return true;
    } catch (error) {
      if (error instanceof AuthenticationError) {
        clearAdminSession();
        router.replace("/login");
      } else {
        setErrorMessage(error instanceof Error ? error.message : "Could not update report");
      }
      return false;
    }
  }

  function signOut() {
    clearAdminSession();
    router.replace("/login");
  }

  return { reports, isLoading, errorMessage, updateReport, signOut };
}
