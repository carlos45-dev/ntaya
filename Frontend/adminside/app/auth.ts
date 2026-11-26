export type AdminSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
};

const sessionKey = "ntaya-admin-session";
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "https://ntaya.vercel.app"
).replace(/\/+$/, "");

export class AuthenticationError extends Error {}

function isAdminSession(value: unknown): value is AdminSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.access_token === "string" &&
    typeof session.refresh_token === "string" &&
    typeof session.expires_at === "number"
  );
}

export function saveAdminSession(session: AdminSession) {
  sessionStorage.setItem(sessionKey, JSON.stringify(session));
}

export function clearAdminSession() {
  sessionStorage.removeItem(sessionKey);
}

export function readAdminSession(): AdminSession | null {
  const value = sessionStorage.getItem(sessionKey);
  if (!value) return null;

  try {
    const session: unknown = JSON.parse(value);
    if (isAdminSession(session)) return session;
  } catch {
    clearAdminSession();
    return null;
  }

  clearAdminSession();
  return null;
}

async function refreshAdminSession(session: AdminSession): Promise<AdminSession> {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });

  if (!response.ok) {
    clearAdminSession();
    throw new AuthenticationError("Your session expired. Please sign in again.");
  }

  const refreshed: unknown = await response.json();
  if (!isAdminSession(refreshed)) {
    clearAdminSession();
    throw new AuthenticationError("The server returned an invalid session.");
  }

  saveAdminSession(refreshed);
  return refreshed;
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  let session = readAdminSession();
  if (!session) throw new AuthenticationError("Please sign in to continue.");

  if (session.expires_at <= Math.floor(Date.now() / 1000) + 30) {
    session = await refreshAdminSession(session);
  }

  const sendRequest = (accessToken: string) => {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${accessToken}`);
    return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  };

  let response = await sendRequest(session.access_token);
  if (response.status === 401) {
    session = await refreshAdminSession(session);
    response = await sendRequest(session.access_token);
  }

  return response;
}

export async function getApiError(response: Response) {
  const body: unknown = await response.json().catch(() => null);
  if (body && typeof body === "object" && "error" in body) {
    const message = body.error;
    if (typeof message === "string") return message;
  }
  return `Request failed (${response.status})`;
}
