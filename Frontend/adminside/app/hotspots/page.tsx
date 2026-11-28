"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useReports } from "../useReports";
import {
  findHotspots,
  nearestNeighbour,
  positionOf,
  HOTSPOT_DISTANCE,
  HOTSPOT_MIN_REPORTS,
} from "../analysis/geo";
import AdminShell from "../../components/AdminShell";

const AnalysisMap = dynamic(() => import("../../components/AnalysisMap"), { ssr: false });

export default function HotspotsPage() {
  const { reports, isLoading, errorMessage, signOut } = useReports();
  const [selected, setSelected] = useState<string | null>(null);

  const verified = useMemo(() => reports.filter((r) => r.status === "Verified"), [reports]);
  const hotspots = useMemo(() => findHotspots(verified), [verified]);
  const pattern = useMemo(() => nearestNeighbour(verified.map(positionOf)), [verified]);
  const clustered = new Set(hotspots.flatMap((h) => h.members.map((r) => r.id)));
  const current = hotspots.find((h) => h.name === selected);

  return (
    <AdminShell
      title="Where is the problem?"
      subtitle={`First test whether reports are clustered, then find the clusters. ${verified.length} verified reports.`}
      isLoading={isLoading}
      showLoader={isLoading && reports.length === 0}
      onSignOut={signOut}
    >
      <main className="grid flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)]">
        <section className="isolate h-[60vh] min-w-0 lg:h-auto">
          <AnalysisMap
            fit={current ? current.members.map(positionOf) : verified.map(positionOf)}
            fitKey={`${selected}-${verified.length}`}
            dots={verified.map((r) => ({
              id: r.id,
              position: positionOf(r),
              filled: clustered.has(r.id),
            }))}
            circles={hotspots.map((h) => ({
              id: h.key,
              center: h.center,
              radius: h.radius,
              color: "#9a3412",
              label: h.name,
              selected: h.name === selected,
              onClick: () => setSelected(h.name),
            }))}
          />
        </section>

        <aside className="flex flex-col gap-3 overflow-y-auto border-[#e3e7e0] p-5 lg:border-l">
          {errorMessage && (
            <p className="text-red-700" role="alert">{errorMessage}</p>
          )}

          <section className="rounded-xl bg-[#eaf0e6] p-4">
            <p className="text-[#3f4a43]">Average nearest neighbour</p>
            {pattern ? (
              <>
                <p className="text-3xl font-bold text-[#264213]">{pattern.pattern}</p>
                <p className="mt-1">
                  Ratio {pattern.ratio.toFixed(2)}, z-score {pattern.z.toFixed(2)}
                </p>
                <p className="mt-2 leading-relaxed text-[#3f4a43]">
                  Each report&apos;s nearest neighbour is {Math.round(pattern.observed)} m away on
                  average. A random pattern would give about {Math.round(pattern.expected)} m.
                </p>
                {pattern.count < 30 && (
                  <p className="mt-2 text-[#7c2d12]">
                    Fewer than 30 reports, so treat this result with caution.
                  </p>
                )}
              </>
            ) : (
              <p className="mt-1">Needs at least 3 verified reports in different places.</p>
            )}
          </section>

          <div>
            <h2 className="text-base font-semibold">Hotspots (DBSCAN)</h2>
            <p className="text-[#4b574f]">
              Within {HOTSPOT_DISTANCE} m, at least {HOTSPOT_MIN_REPORTS} reports
            </p>
          </div>

          {hotspots.map((h) => (
            <button
              key={h.key}
              aria-pressed={h.name === selected}
              onClick={() => setSelected(h.name)}
              className={`flex shrink-0 cursor-pointer justify-between rounded-xl border-2 px-4 py-3 ${
                h.name === selected ? "border-[#9a3412]" : "border-[#e3e7e0]"
              }`}
            >
              <strong>Hotspot {h.name}</strong>
              <span>{h.members.length} reports</span>
            </button>
          ))}

          <p className="text-[#4b574f]">
            {hotspots.length
              ? `${verified.length - clustered.size} reports are isolated`
              : "No hotspots found yet."}
          </p>

          {hotspots.length > 0 && (
            <Link
              href="/sites"
              className="shrink-0 rounded-full bg-[#264213] p-3 text-center font-semibold text-white"
            >
              Suggest legal sites
            </Link>
          )}
        </aside>
      </main>
    </AdminShell>
  );
}
