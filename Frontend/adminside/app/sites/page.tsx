"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSites } from "../analysis/useSites";
import AdminShell from "../../components/AdminShell";
import Spinner from "../../components/Spinner";
const AnalysisMap = dynamic(() => import("../../components/AnalysisMap"), { ssr: false });

export default function SitesPage() {
  const {
    isLoading, hasLoadedReports, errorMessage, signOut, hotspots, features,
    featuresError, retry, sites, saveSite,
  } = useSites();
  const [index, setIndex] = useState(0);
  const site = sites[index] ?? sites[0];


  return (
    <AdminShell
      title="Where should legal sites go?"
      subtitle="Test a possible bin site near each hotspot against the siting rules."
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
            circles={hotspots.map((h) => ({
              id: h.key,
              center: h.center,
              radius: h.radius,
              color: "#9a3412",
              label: h.name,
              dashed: true,
            }))}
            sites={sites.map((s, i) => ({
              id: s.hotspot.key,
              position: s.position,
              label: s.name,
              passes: s.passes,
              selected: s === site,
              onClick: () => setIndex(i),
              onMove: (position) => saveSite(s.hotspot.key, { position, shortlisted: false }),
            }))}
          />
        </section>

        <aside className="flex flex-col gap-3 overflow-y-auto border-[#e3e7e0] p-5 lg:border-l">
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
              message="Loading roads, water and schools..."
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

          {site && (
            <>
              <h2 className="text-base font-semibold">Candidate sites</h2>
              {sites.map((s, i) => (
                <button
                  key={s.hotspot.key}
                  aria-pressed={s === site}
                  onClick={() => setIndex(i)}
                  className={`flex shrink-0 cursor-pointer justify-between rounded-xl border-2 px-4 py-3 ${
                    s === site ? "border-[#264213]" : "border-[#e3e7e0]"
                  }`}
                >
                  <strong>{s.name}, near {s.hotspot.name}</strong>
                  <span>{s.shortlisted ? "Shortlisted" : s.passes ? "Passes" : "Fails"}</span>
                </button>
              ))}

              <dl className="rounded-xl bg-[#f6f7f4] px-4">
                {site.checks.map((c) => (
                  <div key={c.label} className="flex justify-between gap-3 border-b border-[#e3e7e0] py-3">
                    <dt>
                      <strong>{c.label}</strong>
                      <span className="block text-[#4b574f]">Rule: {c.rule}</span>
                    </dt>
                    <dd className="text-right">
                      {Number.isFinite(c.metres) ? `${Math.round(c.metres)} m` : "None nearby"}
                      <span className={`block font-bold ${c.pass ? "text-[#264213]" : "text-[#9a3412]"}`}>
                        {c.pass ? "Pass" : "Fail"}
                      </span>
                    </dd>
                  </div>
                ))}
                <p className="py-3 text-xs text-[#4b574f]">
                  Example rules. Confirm distances with a published guideline.
                </p>
              </dl>

              <p className="text-[#4b574f]">Drag the selected square to try another spot.</p>
              <button
                disabled={!site.passes}
                onClick={() => saveSite(site.hotspot.key, { shortlisted: !site.shortlisted })}
                className="shrink-0 cursor-pointer rounded-full bg-[#264213] p-3 font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#e2e5e2] disabled:text-[#37413a]"
              >
                {!site.passes
                  ? "Does not pass the rules"
                  : site.shortlisted ? "Remove from shortlist" : "Shortlist this site"}
              </button>
              <button
                onClick={() => saveSite(site.hotspot.key, { position: undefined, shortlisted: false })}
                className="shrink-0 cursor-pointer rounded-full border border-[#aab3ac] p-3"
              >
                Reset to suggestion
              </button>
              <Link href="/impact" className="p-2 text-center font-semibold text-[#264213] underline">
                Check impact
              </Link>
            </>
          )}
        </aside>
      </main>
    </AdminShell>
  );
}
