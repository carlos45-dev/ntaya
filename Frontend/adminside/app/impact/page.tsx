"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useSites } from "../analysis/useSites";
import { BUFFERS, insideBuffer } from "../analysis/geo";
import AdminShell from "../../components/AdminShell";
import Spinner from "../../components/Spinner";
const AnalysisMap = dynamic(() => import("../../components/AnalysisMap"), { ssr: false });

const chip = (on: boolean) =>
  `min-w-20 flex-1 cursor-pointer rounded-full border px-3 py-2.5 font-semibold ${
    on ? "border-[#264213] bg-[#264213] text-white" : "border-[#aab3ac] bg-white"
  }`;

export default function ImpactPage() {
  const {
    isLoading, hasLoadedReports, errorMessage, signOut, hotspots, features,
    featuresError, retry, sites,
  } = useSites();
  const [index, setIndex] = useState(0);
  const [radius, setRadius] = useState(BUFFERS[1]);
  const site = sites[index] ?? sites[0];

  const around =
    site && features
      ? {
          hotspot: insideBuffer(site.hotspot.center, radius, features),
          site: insideBuffer(site.position, radius, features),
        }
      : null;
  const yesNo = (value: boolean) => (value ? "Yes" : "No");


  return (
    <AdminShell
      title="What would the impact be?"
      subtitle="Compare what lies around a hotspot and its proposed bin site."
      isLoading={isLoading}
      showLoader={isLoading && !hasLoadedReports}
      onSignOut={signOut}
    >
      <main className="grid flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)]">
        <section className="isolate h-[60vh] min-w-0 lg:h-auto">
          <AnalysisMap
            fit={site ? [site.hotspot.center, site.position] : hotspots.map((h) => h.center)}
            fitKey={site ? site.hotspot.key : "none"}
            water={features?.water}
            schools={features?.schools}
            circles={
              site
                ? [
                    { id: "hotspot", center: site.hotspot.center, radius, color: "#9a3412", label: `Hotspot ${site.hotspot.name}` },
                    { id: "site", center: site.position, radius, color: "#264213", dashed: true },
                  ]
                : []
            }
            sites={
              site
                ? [{ id: "site", position: site.position, label: site.name, passes: site.passes, selected: false }]
                : []
            }
          />
        </section>

        <aside className="flex flex-col gap-4 overflow-y-auto border-[#e3e7e0] p-5 lg:border-l">
          {errorMessage && (
            <p className="text-red-700" role="alert">{errorMessage}</p>
          )}
          {!hotspots.length && (
            <p>No hotspots yet. Verify more reports, then check the Hotspots screen.</p>
          )}
          {hotspots.length > 0 && !features && !featuresError && (
            <Spinner
              centered
              className="h-9 w-9 text-[#264213]"
              message="Loading roads, water, schools and buildings..."
            />
          )}
          {featuresError && (
            <>
              <p className="text-red-700" role="alert">{featuresError}</p>
              <button onClick={retry} className="cursor-pointer rounded-full border border-[#264213] p-3">
                Retry
              </button>
            </>
          )}

          {site && around && (
            <>
              <h2 className="text-base font-semibold">Compare</h2>
              <div className="flex flex-wrap gap-2">
                {sites.map((s, i) => (
                  <button key={s.hotspot.key} aria-pressed={s === site} onClick={() => setIndex(i)} className={chip(s === site)}>
                    {s.hotspot.name} and {s.name}
                  </button>
                ))}
              </div>

              <h2 className="text-base font-semibold">Buffer distance</h2>
              <div className="flex gap-2">
                {BUFFERS.map((b) => (
                  <button key={b} aria-pressed={b === radius} onClick={() => setRadius(b)} className={chip(b === radius)}>
                    {b} m
                  </button>
                ))}
              </div>

              <table className="w-full text-left">
                <thead>
                  <tr className="border-b-2 border-[#264213]">
                    <th scope="col" className="py-2">Within {radius} m</th>
                    <th scope="col" className="p-2">Hotspot {site.hotspot.name}</th>
                    <th scope="col" className="py-2">Site {site.name}</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Buildings", around.hotspot.buildings, around.site.buildings],
                    ["Schools", around.hotspot.schools, around.site.schools],
                    ["Water", yesNo(around.hotspot.water), yesNo(around.site.water)],
                  ].map(([label, hotspot, proposed]) => (
                    <tr key={label} className="border-b border-[#e3e7e0]">
                      <th scope="row" className="py-3 font-medium">{label}</th>
                      <td className="p-3 font-bold">{hotspot}</td>
                      <td className="py-3 font-bold">{proposed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!site.passes && (
                <p role="status" className="rounded-xl bg-[#fdebd8] p-3 text-[#7c2d12]">
                  {site.name} does not pass the siting rules, so it should not be proposed yet.
                </p>
              )}
              <p className="leading-relaxed text-[#4b574f]">
                This shows what is nearby and possibly at risk. It does not measure pollution.
                Counts come from OpenStreetMap and may miss unmapped places.
              </p>
            </>
          )}
        </aside>
      </main>
    </AdminShell>
  );
}
