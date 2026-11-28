// Roads, water, schools and buildings from OpenStreetMap (Overpass API)
import type { Position } from "../data/data";
import type { MapFeatures } from "./geo";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const RADIUS = 900; // metres around each hotspot
const cache = new Map<string, Promise<MapFeatures>>();

type Point = { lat: number; lon: number };
type Element = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  geometry?: Point[];
  bounds?: { minlat: number; minlon: number; maxlat: number; maxlon: number };
  tags?: Record<string, string>;
};

function buildQuery(centers: Position[]) {
  const parts = centers.map(([lat, lng]) => {
    const near = `(around:${RADIUS},${lat.toFixed(5)},${lng.toFixed(5)})`;
    return [
      `way["highway"~"^(trunk|primary|secondary|tertiary|unclassified|residential|service|living_street|track)$"]${near};`,
      `way["waterway"~"^(river|stream|canal)$"]${near};`,
      `way["natural"="water"]${near};`,
      `nwr["amenity"="school"]${near};`,
      `way["building"]${near};`,
    ].join("");
  });
  return `[out:json][timeout:60];(${parts.join("")});out geom;`;
}

function shapeOf(e: Element): Position[] {
  if (e.type === "node") return [[e.lat!, e.lon!]];
  if (e.geometry) return e.geometry.map((p) => [p.lat, p.lon]);
  if (!e.bounds) return [];
  // Relations: use the middle of their bounding box
  const { minlat, maxlat, minlon, maxlon } = e.bounds;
  return [[(minlat + maxlat) / 2, (minlon + maxlon) / 2]];
}

function parse(elements: Element[]): MapFeatures {
  const features: MapFeatures = { roads: [], water: [], schools: [], buildings: [] };
  for (const e of elements) {
    const shape = shapeOf(e);
    const tags = e.tags ?? {};
    if (!shape.length) continue;

    if (tags.amenity === "school") features.schools.push(shape);
    else if (tags.highway) features.roads.push(shape);
    else if (tags.waterway || tags.natural === "water") features.water.push(shape);

    // A school building counts as a building too
    if (tags.building) {
      features.buildings.push([
        shape.reduce((sum, p) => sum + p[0], 0) / shape.length,
        shape.reduce((sum, p) => sum + p[1], 0) / shape.length,
      ]);
    }
  }
  return features;
}

async function request(query: string) {
  const response = await fetch(OVERPASS_URL, {
    method: "POST",
    body: new URLSearchParams({ data: query }),
  });
  if (!response.ok) {
    throw new Error(`OpenStreetMap is busy (error ${response.status}). Wait a moment and retry.`);
  }
  const result = (await response.json()) as { elements: Element[]; remark?: string };
  if (result.remark?.includes("error")) {
    throw new Error("OpenStreetMap could not finish the request. Wait a moment and retry.");
  }
  return parse(result.elements);
}

// Cached, so moving between screens does not ask OpenStreetMap again
export function loadMapFeatures(centers: Position[]) {
  const query = buildQuery(centers);
  let result = cache.get(query);
  if (!result) {
    result = request(query);
    cache.set(query, result);
    result.catch(() => cache.delete(query));
  }
  return result;
}