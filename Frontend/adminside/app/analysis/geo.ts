// Spatial analysis used by the admin screens. All distances are in metres.
import type { Position, Report } from "../data/data";

export const HOTSPOT_DISTANCE = 200; // DBSCAN search distance
export const HOTSPOT_MIN_REPORTS = 3; // including the report itself
export const BUFFERS = [100, 250, 500];
// Example siting rules: confirm these with a published guideline
export const RULES = { maxRoad: 50, minWater: 100, minSchool: 150 };
const SITE_SEARCH = 300; // how far from a hotspot a site may be suggested

export type MapFeatures = {
  roads: Position[][];
  water: Position[][];
  schools: Position[][];
  buildings: Position[];
};

export type Hotspot = {
  name: string;
  key: string;
  members: Report[];
  center: Position;
  radius: number;
};

// Flat x, y in metres around an origin; accurate enough across a city
function toXY(p: Position, origin: Position): [number, number] {
  const metresPerLng = 111320 * Math.cos((origin[0] * Math.PI) / 180);
  return [(p[1] - origin[1]) * metresPerLng, (p[0] - origin[0]) * 110574];
}

export function distance(a: Position, b: Position) {
  const [x, y] = toXY(b, a);
  return Math.hypot(x, y);
}

export const positionOf = (r: Report): Position => r.corrected ?? r.submitted;

// Question 1a: is the pattern clustered? (same formula as QGIS)
export function nearestNeighbour(points: Position[]) {
  const count = points.length;
  if (count < 3) return null;

  const xy = points.map((p) => toXY(p, points[0]));
  const xs = xy.map((p) => p[0]);
  const ys = xy.map((p) => p[1]);
  // Study area = bounding box of the reports
  const area =
    (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
  if (area <= 0) return null;

  const total = xy.reduce((sum, a, i) => {
    let nearest = Infinity;
    xy.forEach((b, j) => {
      if (i !== j) nearest = Math.min(nearest, Math.hypot(a[0] - b[0], a[1] - b[1]));
    });
    return sum + nearest;
  }, 0);

  const observed = total / count;
  const expected = 0.5 / Math.sqrt(count / area);
  const standardError = 0.26136 / Math.sqrt(count ** 2 / area);
  const z = (observed - expected) / standardError;
  const pattern = z < -1.96 ? "Clustered" : z > 1.96 ? "Dispersed" : "No clear pattern";

  return { count, observed, expected, ratio: observed / expected, z, pattern };
}

// Question 1b: DBSCAN clustering
export function findHotspots(reports: Report[]): Hotspot[] {
  const points = reports.map(positionOf);
  const neighbours = points.map((p) =>
    points.flatMap((q, j) => (distance(p, q) <= HOTSPOT_DISTANCE ? [j] : []))
  );
  const isCore = (i: number) => neighbours[i].length >= HOTSPOT_MIN_REPORTS;
  const cluster: number[] = points.map(() => -1);
  let clusters = 0;

  points.forEach((_, start) => {
    if (cluster[start] !== -1 || !isCore(start)) return;
    cluster[start] = clusters;
    const queue = [start];
    while (queue.length) {
      const current = queue.pop()!;
      if (!isCore(current)) continue;
      for (const next of neighbours[current]) {
        if (cluster[next] !== -1) continue;
        cluster[next] = clusters;
        queue.push(next);
      }
    }
    clusters++;
  });

  return Array.from({ length: clusters }, (_, id) =>
    reports.filter((_, i) => cluster[i] === id)
  )
    .sort((a, b) => b.length - a.length)
    .map((members, i) => {
      const positions = members.map(positionOf);
      const center: Position = [
        positions.reduce((sum, p) => sum + p[0], 0) / positions.length,
        positions.reduce((sum, p) => sum + p[1], 0) / positions.length,
      ];
      return {
        name: String.fromCharCode(65 + i),
        key: members.map((r) => r.id).sort().join("-"),
        members,
        center,
        radius: Math.max(...positions.map((p) => distance(center, p))) + 30,
      };
    });
}

// Distance from a point to a line or outline. Inside a closed area counts as 0.
export function distanceToShape(p: Position, shape: Position[], isArea: boolean) {
  const xy = shape.map((q) => toXY(q, p)); // p becomes (0, 0)
  if (xy.length === 1) return Math.hypot(...xy[0]);

  let best = Infinity;
  let inside = false;
  for (let i = 1; i < xy.length; i++) {
    const [ax, ay] = xy[i - 1];
    const [bx, by] = xy[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    if (ay > 0 !== by > 0 && ax - (ay * dx) / dy > 0) inside = !inside;
  }

  const first = shape[0];
  const last = shape[shape.length - 1];
  const closed = first[0] === last[0] && first[1] === last[1];
  return isArea && closed && inside ? 0 : best;
}

const nearest = (p: Position, shapes: Position[][], isArea: boolean) =>
  shapes.reduce((best, s) => Math.min(best, distanceToShape(p, s, isArea)), Infinity);

// Question 2: does a site pass the rules?
export function checkSite(p: Position, features: MapFeatures) {
  const road = nearest(p, features.roads, false);
  const water = nearest(p, features.water, true);
  const school = nearest(p, features.schools, true);
  return [
    { label: "To road", rule: `${RULES.maxRoad} m or less`, metres: road, pass: road <= RULES.maxRoad },
    { label: "To water", rule: `${RULES.minWater} m or more`, metres: water, pass: water >= RULES.minWater },
    { label: "To school", rule: `${RULES.minSchool} m or more`, metres: school, pass: school >= RULES.minSchool },
  ];
}

// The roadside point closest to the hotspot that passes every rule
export function suggestSite(center: Position, features: MapFeatures): Position {
  const roadside: Position[] = [];
  for (const road of features.roads) {
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1];
      const b = road[i];
      const steps = Math.max(1, Math.ceil(distance(a, b) / 20)); // every 20 m
      for (let s = 0; s <= steps; s++) {
        const point: Position = [
          a[0] + ((b[0] - a[0]) * s) / steps,
          a[1] + ((b[1] - a[1]) * s) / steps,
        ];
        if (distance(center, point) <= SITE_SEARCH) roadside.push(point);
      }
    }
  }
  roadside.sort((a, b) => distance(center, a) - distance(center, b));
  const passing = roadside.find((p) => checkSite(p, features).every((c) => c.pass));
  return passing ?? roadside[0] ?? center;
}

// Question 3: what lies inside a buffer around a point?
export function insideBuffer(p: Position, radius: number, features: MapFeatures) {
  return {
    buildings: features.buildings.filter((b) => distance(p, b) <= radius).length,
    schools: features.schools.filter((s) => distanceToShape(p, s, true) <= radius).length,
    water: nearest(p, features.water, true) <= radius,
  };
}