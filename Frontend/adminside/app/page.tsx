"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { Position } from "./data/data";
import { statusColors } from "./data/data";
import { useReports } from "./useReports";
import AdminShell from "../components/AdminShell";

// Leaflet needs the browser's window object, so skip server rendering
const MapView = dynamic(() => import("../components/mapview/Mapview"), { ssr: false });

const format = (p: Position) => p.map((n) => n.toFixed(6)).join(", ");

export default function Home() {
  const { reports, isLoading, errorMessage, updateReport, signOut } = useReports();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selected = reports.find((r) => r.id === selectedId) ?? reports[0];
  const count = (status: string) => reports.filter((r) => r.status === status).length;

  return (
    <AdminShell
      title="Review reports"
      subtitle="Check each location before it is used in the analysis."
      isLoading={isLoading}
      onSignOut={signOut}
      actions={
        <dl className="flex gap-6 text-white">
          {["Pending", "Verified", "Rejected"].map((status) => (
            <div key={status} className="flex flex-col-reverse">
              <dt className="text-white/75">{status}</dt>
              <dd className="text-2xl font-bold">{count(status)}</dd>
            </div>
          ))}
        </dl>
      }
    >
      {errorMessage && (
        <p className="px-6 py-2 text-red-700" role="alert">
          {errorMessage}
        </p>
      )}

      {!selected ? (
        !errorMessage && <p className="p-6">No reports have been submitted yet.</p>
      ) : (
        <main className="grid flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[230px_minmax(0,1fr)_290px] lg:grid-rows-[minmax(0,1fr)]">
          <section
            aria-label="Report list"
            className="flex max-h-72 flex-col gap-2 overflow-y-auto border-[#e3e7e0] p-4 lg:max-h-none lg:border-r"
          >
            {reports.map((r) => (
              <button
                key={r.id}
                aria-pressed={r.id === selected.id}
                className={`flex shrink-0 cursor-pointer flex-col gap-1 rounded-xl border-2 px-3 py-2.5 text-left ${
                  r.id === selected.id
                    ? "border-[#264213] bg-[#eaf0e6]"
                    : "border-[#e3e7e0] bg-white"
                }`}
                onClick={() => setSelectedId(r.id)}
              >
                <strong>Report #{r.id}</strong>
                <span className="flex justify-between gap-2 text-[#4b574f]">
                  <span>{r.createdAt}</span>
                  <span className="font-semibold" style={{ color: statusColors[r.status] }}>
                    {r.status}
                  </span>
                </span>
              </button>
            ))}
          </section>

          <section className="isolate h-[60vh] min-w-0 lg:h-auto">
            <MapView
              reports={reports}
              selectedId={selected.id}
              onSelect={setSelectedId}
              onMove={(position) =>
                void updateReport(selected, { corrected: position, status: "Pending" })
              }
            />
          </section>

          <aside className="flex flex-col gap-3 overflow-y-auto border-[#e3e7e0] p-4 lg:border-l">
            <h2 className="text-lg font-semibold">Report #{selected.id}</h2>
            {selected.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="h-40 w-full shrink-0 rounded-xl bg-[#eaf0e6] object-cover"
                src={selected.photoUrl}
                alt="Reported dumping"
              />
            ) : (
              <div className="flex h-40 w-full shrink-0 items-center justify-center rounded-xl bg-[#eaf0e6]">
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
              className="shrink-0 cursor-pointer rounded-full bg-[#264213] p-3 font-semibold text-white hover:bg-[#1b300d]"
              onClick={() =>
                void updateReport(selected, {
                  corrected: selected.corrected ?? selected.submitted,
                  status: "Verified",
                })
              }
            >
              Save and verify
            </button>
            <div className="flex gap-2">
              <button
                className="flex-1 cursor-pointer rounded-full border border-[#aab3ac] p-3"
                onClick={() =>
                  void updateReport(selected, { corrected: null, status: "Pending" })
                }
              >
                Reset pin
              </button>
              <button
                className="flex-1 cursor-pointer rounded-full border border-[#aab3ac] p-3"
                onClick={() => void updateReport(selected, { status: "Rejected" })}
              >
                Reject
              </button>
            </div>
          </aside>
        </main>
      )}
    </AdminShell>
  );
}
