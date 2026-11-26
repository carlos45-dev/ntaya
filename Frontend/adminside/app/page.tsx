"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { Position, Report } from "./data/data";
import { sampleReports, statusColors } from "./data/data";

// Leaflet needs the browser's window object, so skip server rendering
const MapView = dynamic(() => import("../components/mapview/Mapview"), { ssr: false });

const format = (p: Position) => p.map((n) => n.toFixed(6)).join(", ");

export default function Home() {
  const [reports, setReports] = useState<Report[]>(sampleReports);
  const [selectedId, setSelectedId] = useState(sampleReports[0].id);

  const selected = reports.find((r) => r.id === selectedId)!;
  const pending = reports.filter((r) => r.status === "Pending").length;

  function update(changes: Partial<Report>) {
    setReports((current) =>
      current.map((r) => (r.id === selectedId ? { ...r, ...changes } : r))
    );
  }

  return (
    <main className="flex h-screen flex-col bg-white font-sans text-[#17201b] max-[800px]:h-auto">
      <header className="border-b border-[#ddd] px-5 py-[14px] text-lg font-semibold">
        Dumping Reports Admin
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[260px_minmax(0,1fr)_300px] max-[800px]:grid-cols-1">
        <section className="flex flex-col gap-3 overflow-y-auto border-r border-[#ddd] p-4 max-[800px]:border-r-0">
          <p>{pending} waiting for review</p>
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
          <MapView
            reports={reports}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onMove={(position) => update({ corrected: position, status: "Pending" })}
          />
        </section>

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
              update({ corrected: selected.corrected ?? selected.submitted, status: "Verified" })
            }
          >
            Save and verify
          </button>
          <button
            className="cursor-pointer rounded-md border border-[#aaa] bg-white p-2.5 text-inherit"
            onClick={() => update({ corrected: null, status: "Pending" })}
          >
            Reset pin
          </button>
          <button
            className="cursor-pointer rounded-md border border-[#aaa] bg-white p-2.5 text-inherit"
            onClick={() => update({ status: "Rejected" })}
          >
            Reject
          </button>
        </aside>
      </div>
    </main>
  );
}