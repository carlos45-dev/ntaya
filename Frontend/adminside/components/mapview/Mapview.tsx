"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Position, Report } from "../../app/data/data";
import { statusColors } from "../../app/data/data";

type Props = {
  reports: Report[];
  selectedId: number;
  onSelect: (id: number) => void;
  onMove: (position: Position) => void;
};

function pinIcon(color: string, selected: boolean) {
  const size = selected ? 26 : 16;
  const border = selected ? "#111" : "#fff";
  return L.divIcon({
    className: "",
    html: `<div style="width:${size}px;height:${size}px;box-sizing:border-box;border-radius:50%;background:${color};border:3px solid ${border};box-shadow:0 0 4px #000"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

// Moves the map to the selected report
function PanTo({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.panTo([lat, lng]);
  }, [map, lat, lng]);
  return null;
}

export default function MapView({ reports, selectedId, onSelect, onMove }: Props) {
  const selected = reports.find((r) => r.id === selectedId)!;

  return (
    <MapContainer center={selected.submitted} zoom={15} style={{ height: "100%" }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <PanTo lat={selected.submitted[0]} lng={selected.submitted[1]} />
      {reports.map((r) => (
        <Marker
          key={r.id}
          position={r.corrected ?? r.submitted}
          icon={pinIcon(statusColors[r.status], r.id === selectedId)}
          draggable={r.id === selectedId}
          eventHandlers={{
            click: () => onSelect(r.id),
            dragend: (e) => {
              const { lat, lng } = (e.target as L.Marker).getLatLng();
              onMove([lat, lng]);
            },
          }}
        />
      ))}
    </MapContainer>
  );
}