"use client";

import { useEffect, useMemo, useState } from "react";
import type { Position } from "../data/data";
import { useReports } from "../useReports";
import { checkSite, findHotspots, suggestSite, type MapFeatures } from "./geo";
import { loadMapFeatures } from "./osm";

type Saved = Record<string, { position?: Position; shortlisted?: boolean }>;
const STORAGE_KEY = "candidate-sites";

function readSaved(): Saved {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

// Hotspots, map features and a candidate site for each hotspot
export function useSites() {
  const { reports, isLoading, errorMessage, signOut } = useReports();
  const hotspots = useMemo(
    () => findHotspots(reports.filter((r) => r.status === "Verified")),
    [reports]
  );
  const key = hotspots.map((h) => h.key).join("|");

  const [result, setResult] = useState<{ key: string; data?: MapFeatures; error?: string }>({
    key: "",
  });
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState<Saved>(readSaved);

  useEffect(() => {
    if (!hotspots.length) return;
    let isCurrent = true;
    loadMapFeatures(hotspots.map((h) => h.center))
      .then((data) => isCurrent && setResult({ key, data }))
      .catch(
        (error: Error) => isCurrent && setResult({ key, error: error.message })
      );
    return () => {
      isCurrent = false;
    };
  }, [hotspots, key, attempt]);

  const features = result.key === key ? result.data : undefined;

  const sites = useMemo(() => {
    if (!features) return [];
    return hotspots.map((hotspot, i) => {
      const position =
        saved[hotspot.key]?.position ?? suggestSite(hotspot.center, features);
      const checks = checkSite(position, features);
      const passes = checks.every((c) => c.pass);
      return {
        name: `S${i + 1}`,
        hotspot,
        position,
        checks,
        passes,
        shortlisted: passes && Boolean(saved[hotspot.key]?.shortlisted),
      };
    });
  }, [features, hotspots, saved]);

  // Kept in this browser only
  function saveSite(hotspotKey: string, changes: Saved[string]) {
    setSaved((current) => {
      const next = { ...current, [hotspotKey]: { ...current[hotspotKey], ...changes } };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage can be blocked; the change still applies until reload
      }
      return next;
    });
  }

  return {
    isLoading,
    hasLoadedReports: reports.length > 0 || !isLoading,
    errorMessage,
    signOut,
    hotspots,
    features,
    featuresError: result.key === key ? result.error : undefined,
    retry: () => {
      setResult({ key: "" });
      setAttempt((n) => n + 1);
    },
    sites,
    saveSite,
  };
}
