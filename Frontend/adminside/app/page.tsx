"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { Position, Report } from "./data/data";
import { statusColors } from "./data/data";
import {
  apiFetch,
  AuthenticationError,
  clearAdminSession,
  getApiError,
  readAdminSession,
} from "./auth";
import LogoLoader from "../components/LogoLoader";

// Leaflet needs the browser's window object, so skip server rendering
const MapView = dynamic(() => import("../components/mapview/Mapview"), { ssr: false });

const format = (p: Position) => p.map((n) => n.toFixed(6)).join(", ");

export default function Home() {
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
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
        if (!isCurrent) return;
        setReports(loadedReports);
        setSelectedId(loadedReports[0]?.id ?? null);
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

  const selected = reports.find((r) => r.id === selectedId);
  const pending = reports.filter((r) => r.status === "Pending").length;

  async function update(changes: Partial<Report>) {
    if (!selected) return;

    const updatedValues = {
      corrected: changes.corrected === undefined ? selected.corrected : changes.corrected,
      status: changes.status ?? selected.status,
    };

    try {
      const response = await apiFetch(`/reports/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedValues),
      });
      if (response.status === 401 || response.status === 403) {
        clearAdminSession();
        router.replace("/login");
        return;
      }
      if (!response.ok) throw new Error(await getApiError(response));

      const updatedReport = (await response.json()) as Report;
      setReports((current) =>
        current.map((report) => (report.id === updatedReport.id ? updatedReport : report))
      );
      setErrorMessage(null);
    } catch (error) {
      if (error instanceof AuthenticationError) {
        clearAdminSession();
        router.replace("/login");
      } else {
        setErrorMessage(error instanceof Error ? error.message : "Could not update report");
      }
    }
  }

  function signOut() {
    clearAdminSession();
    router.replace("/login");
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-green-50 via-gray-50 to-white">
        <LogoLoader className="h-28 w-28" />
      </main>
    );
  }

  if (!reports.length) {
    return (
      <main className="flex min-h-screen flex-col bg-white font-sans text-[#17201b]">
        <header className="flex items-center justify-between border-b border-[#ddd] px-5 py-[14px] text-lg font-semibold">
          Dumping Reports Admin
          <button
            className="rounded-md border border-[#aaa] px-3 py-2 text-sm"
            onClick={signOut}
          >
            Sign out
          </button>
        </header>
        <section className="p-6">
          {errorMessage ? (
            <p className="text-red-700" role="alert">{errorMessage}</p>
          ) : (
            <p>No reports have been submitted yet.</p>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="flex h-screen flex-col bg-white font-sans text-[#17201b] max-[800px]:h-auto">
      <header className="flex items-center justify-between border-b border-[#ddd] px-5 py-[14px] text-lg font-semibold">
        Dumping Reports Admin
        <button
          className="rounded-md border border-[#aaa] px-3 py-2 text-sm"
          onClick={signOut}
        >
          Sign out
        </button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[260px_minmax(0,1fr)_300px] max-[800px]:grid-cols-1">
        <section className="flex flex-col gap-3 overflow-y-auto border-r border-[#ddd] p-4 max-[800px]:border-r-0">
          <p>{pending} waiting for review</p>
          {errorMessage && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
              {errorMessage}
            </p>
          )}
          {reports.map((r) => (
            <button
              key={r.id}
              className={`flex cursor-pointer flex-col gap-1 rounded-lg border-2 bg-white px-3 py-2.5 text-left ${
                r.id === selectedId ? "border-[#17201b]" : "border-[#ddd]"
              }`}
              onClick={() => setSelectedId(r.id)}
            >
              <strong>Report #{r.id}</strong>
              <span>{r.createdAt}</span>
              <span style={{ color: statusColors[r.status] }}>{r.status}</span>
            </button>
          ))}
        </section>

        <section className="min-w-0 max-[800px]:h-[60vh]">
          {selected && (
            <MapView
              reports={reports}
              selectedId={selected.id}
              onSelect={setSelectedId}
              onMove={(position) => void update({ corrected: position, status: "Pending" })}
            />
          )}
        </section>

        {selected && (
          <aside className="flex flex-col gap-3 overflow-y-auto border-l border-[#ddd] p-4 max-[800px]:border-l-0">
            <h2 className="text-lg font-semibold">Report #{selected.id}</h2>
            {selected.photoUrl ? (
              <img
                className="flex h-40 w-full shrink-0 items-center justify-center rounded-lg bg-gray-200 object-cover"
                src={selected.photoUrl}
                alt="Reported dumping"
              />
            ) : (
              <div className="flex h-40 w-full shrink-0 items-center justify-center rounded-lg bg-gray-200">
                No photo yet
              </div>
            )}
            <p>{selected.description}</p>
            <p>
              <strong>Submitted location</strong>
              <br />
              {format(selected.submitted)}
            </p>
            <p>
              <strong>Corrected location</strong>
              <br />
              {selected.corrected ? format(selected.corrected) : "Not moved yet"}
            </p>
            <button
              className="cursor-pointer rounded-md border border-[#1d4ed8] bg-[#1d4ed8] p-2.5 text-white"
              onClick={() =>
                void update({
                  corrected: selected.corrected ?? selected.submitted,
                  status: "Verified",
                })
              }
            >
              Save and verify
            </button>
            <button
              className="cursor-pointer rounded-md border border-[#aaa] bg-white p-2.5 text-inherit"
              onClick={() => void update({ corrected: null, status: "Pending" })}
            >
              Reset pin
            </button>
            <button
              className="cursor-pointer rounded-md border border-[#aaa] bg-white p-2.5 text-inherit"
              onClick={() => void update({ status: "Rejected" })}
            >
              Reject
            </button>
          </aside>
        )}
      </div>
    </main>
  );
}