export type Status = "Pending" | "Verified" | "Rejected";
export type Position = [number, number]; // [latitude, longitude]

export type Report = {
  id: number;
  createdAt: string;
  description: string;
  photoUrl?: string;
  submitted: Position; // what the reporter sent, never changed
  corrected: Position | null; // set by the admin
  status: Status;
};

export const statusColors: Record<Status, string> = {
  Pending: "#d97706",
  Verified: "#1d4ed8",
  Rejected: "#6b7280",
};

// Sample data near Blantyre; this will come from the database later
export const sampleReports: Report[] = [
  {
    id: 1,
    createdAt: "2026-11-26",
    description: "Household waste beside the road.",
    submitted: [-15.786, 35.006],
    corrected: null,
    status: "Pending",
  },
  {
    id: 2,
    createdAt: "2026-11-25",
    description: "Plastic and food waste near a stream.",
    submitted: [-15.7905, 35.0125],
    corrected: null,
    status: "Pending",
  },
  {
    id: 3,
    createdAt: "2026-11-24",
    description: "Rubble dumped on open ground.",
    submitted: [-15.7812, 35.0001],
    corrected: null,
    status: "Pending",
  },
];