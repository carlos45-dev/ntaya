"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Position } from "../app/data/data";

type AnalysisMapProps = {
  fit: Position[];
  fitKey: string;
  dots?: { id: number; position: Position; filled: boolean }[];
  circles?: {
    id: string;
    center: Position;
    radius: number;
    color: string;
    label?: string;
    selected?: boolean;
    dashed?: boolean;
    onClick?: () => void;
  }[];
  sites?: {
    id: string;
    position: Position;
    label: string;
    passes: boolean;
    selected: boolean;
    onClick?: () => void;
    onMove?: (position: Position) => void;
  }[];
  water?: Position[][];
  schools?: Position[][];
};

function MapTiles() {
  const map = useMap();
  useEffect(() => {
    // A child only mounts after the map context is available. Invalidate the
    // dimensions after layout so tiles don't initialize against a zero-sized
    // or transitioning container.
    const frame = requestAnimationFrame(() => map.invalidateSize(false));
    return () => cancelAnimationFrame(frame);
  }, [map]);
  return (
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
  );
}

function Fit({ points, fitKey }: { points: Position[]; fitKey: string }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 16, { animate: false });
    else if (points.length > 1) map.fitBounds(points, { padding: [60, 60], maxZoom: 16, animate: false });
    // Only refit when the key changes, not on every redraw
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);
  return null;
}

function siteIcon(label: string, passes: boolean, selected: boolean) {
  const color = passes ? "#264213" : "#6b736d";
  const ring = selected ? "#f59e0b" : "#fff";
  return L.divIcon({
    className: "",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;box-sizing:border-box;border-radius:8px;border:4px solid ${ring};background:${color};color:#fff;font:700 12px sans-serif;box-shadow:0 0 4px #0008">${label}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function labelIcon(text: string) {
  return L.divIcon({
    className: "",
    html: `<span style="position:absolute;transform:translate(-50%,-100%);padding:2px 8px;border-radius:6px;background:#fff;color:#17201b;font:700 12px sans-serif;white-space:nowrap;box-shadow:0 0 4px #0006">${text}</span>`,
    iconSize: [0, 0],
  });
}

export default function AnalysisMap({
  fit,
  fitKey,
  dots = [],
  circles = [],
  sites = [],
  water = [],
  schools = [],
}: AnalysisMapProps) {
  const pathname = usePathname();
  return (
    <MapContainer key={pathname} center={fit[0] ?? [-15.786, 35.006]} zoom={14} style={{ height: "100%" }}>
      <MapTiles />
      <Fit points={fit} fitKey={fitKey} />

      {water.map((line, i) => (
        <Polyline key={i} positions={line} pathOptions={{ color: "#2b7bb9", weight: 4 }} />
      ))}
      {schools.map((shape, i) => (
        <CircleMarker
          key={i}
          center={shape[0]}
          radius={5}
          pathOptions={{ color: "#fff", weight: 2, fillColor: "#17201b", fillOpacity: 1 }}
        >
          <Tooltip>School</Tooltip>
        </CircleMarker>
      ))}
      {circles.map((c) => (
        <Circle
          key={`${c.id}-${c.dashed ? "dashed" : "solid"}`}
          center={c.center}
          radius={c.radius}
          pathOptions={{
            color: c.color,
            weight: c.selected ? 4 : 2,
            fillOpacity: c.selected ? 0.25 : 0.08,
            dashArray: c.dashed ? "8 6" : undefined,
          }}
          eventHandlers={{ click: () => c.onClick?.() }}
        />
      ))}
      {/* Labels sit on the top edge of each circle, clear of the points */}
      {circles.map(
        (c) =>
          c.label && (
            <Marker
              key={`${c.id}-label`}
              position={[c.center[0] + c.radius / 110574, c.center[1]]}
              icon={labelIcon(c.label)}
              interactive={false}
              keyboard={false}
            />
          )
      )}
      {dots.map((d) => (
        <CircleMarker
          key={d.id}
          center={d.position}
          radius={6}
          pathOptions={{
            color: d.filled ? "#fff" : "#264213",
            weight: 2,
            fillColor: d.filled ? "#264213" : "#fff",
            fillOpacity: 1,
          }}
        >
          <Tooltip>Report #{d.id}</Tooltip>
        </CircleMarker>
      ))}
      {sites.map((s) => (
        <Marker
          key={s.id}
          position={s.position}
          icon={siteIcon(s.label, s.passes, s.selected)}
          draggable={Boolean(s.onMove) && s.selected}
          eventHandlers={{
            click: () => s.onClick?.(),
            dragend: (e) => {
              const { lat, lng } = (e.target as L.Marker).getLatLng();
              s.onMove?.([lat, lng]);
            },
          }}
        />
      ))}
    </MapContainer>
  );
}
