"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { Position } from "./data/data";
import { statusColors } from "./data/data";
import { useReports } from "./useReports";
import AdminShell from "../components/AdminShell";
import Spinner from "../components/Spinner";

// Leaflet needs the browser's window object, so skip server rendering
const MapView = dynamic(() => import("../components/mapview/Mapview"), { ssr: false });

const format = (p: Position) => p.map((n) => n.toFixed(6)).join(", ");

export default function Home() {
  const { reports, isLoading, errorMessage, updateReport, signOut } = useReports();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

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
        <main className="grid flex-1 grid-cols-1 gap-3 p-4 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)_76px] lg:gap-3 lg:p-5">
          <section className="isolate order-1 min-h-[55vh] min-w-0 overflow-hidden rounded-xl border border-[#e3e7e0] lg:col-start-1 lg:row-start-1 lg:min-h-0">
            <MapView
              reports={reports}
              selectedId={selected.id}
              onSelect={setSelectedId}
              onMove={(position) =>
                void updateReport(selected, { corrected: position, status: "Pending" })
              }
            />
          </section>

          <section
            aria-label="Report list"
            className="order-2 flex max-h-36 min-w-0 flex-row gap-1.5 overflow-x-auto overflow-y-hidden rounded-xl border border-[#e3e7e0] p-1.5 lg:col-start-1 lg:row-start-2 lg:max-h-none"
          >
            {reports.map((r) => (
              <button
                key={r.id}
                aria-pressed={r.id === selected.id}
                className={`flex w-44 shrink-0 cursor-pointer flex-col gap-0 rounded-lg border px-2 py-1 text-left text-[11px] leading-tight ${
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

          <aside className="order-3 flex min-h-0 flex-col gap-3 overflow-y-auto rounded-xl border border-[#e3e7e0] p-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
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
            {saveMessage && (
              <p className="text-sm font-medium text-[#264213]" role="status">
                {saveMessage}
              </p>
            )}
            <button
              disabled={isSaving}
              className="shrink-0 cursor-pointer rounded-full bg-[#264213] p-3 font-semibold text-white hover:bg-[#1b300d] disabled:cursor-wait disabled:opacity-70"
              onClick={async () => {
                setIsSaving(true);
                setSaveMessage(null);
                const succeeded = await updateReport(selected, {
                  corrected: selected.corrected ?? selected.submitted,
                  status: "Verified",
                });
                setIsSaving(false);
                setSaveMessage(succeeded ? `Report #${selected.id} saved and verified.` : null);
              }}
            >
              {isSaving ? <Spinner className="mx-auto h-6 w-6" /> : "Save and verify"}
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
