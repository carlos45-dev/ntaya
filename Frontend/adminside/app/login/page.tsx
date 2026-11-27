"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { API_BASE_URL, saveAdminSession, type AdminSession } from "../auth";

function isAdminSession(value: unknown): value is AdminSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.access_token === "string" &&
    typeof session.refresh_token === "string" &&
    typeof session.expires_at === "number"
  );
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        const message =
          result && typeof result === "object" && "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Unable to sign in";
        throw new Error(message);
      }
      if (!isAdminSession(result)) {
        throw new Error("The server returned an invalid session.");
      }

      saveAdminSession(result);
      router.replace("/");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to connect to the authentication server"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-green-50 via-gray-50 to-white px-4 py-12 text-gray-900">
      <section className="w-full max-w-md rounded-3xl border border-gray-100 bg-white px-7 py-10 shadow-xl shadow-green-950/5 sm:px-10 sm:py-12">
        <div className="mb-9 flex flex-col items-center text-center">
          <div className="mb-5 h-28 w-28 rounded-full ring-4 ring-green-50">
            <Image
              alt="Ntaya"
              className="h-full w-full rounded-full object-cover"
              height={785}
              priority
              src="/logo.png"
              width={1046}
            />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Admin portal
          </h1>
        </div>

        {errorMessage && (
          <p className="mt-5 text-sm text-red-700" role="alert">
            {errorMessage}
          </p>
        )}

        <form className="space-y-6" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700" htmlFor="email">
              Email
            </label>
            <input
              autoComplete="username"
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-green-700 focus:ring-4 focus:ring-green-700/10"
              id="email"
              name="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <input
                autoComplete="current-password"
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 pr-12 text-sm outline-none transition placeholder:text-gray-400 focus:border-green-700 focus:ring-4 focus:ring-green-700/10"
                id="password"
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type={isPasswordVisible ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                aria-pressed={isPasswordVisible}
                className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500 transition hover:text-gray-800 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-green-700"
                onClick={() => setIsPasswordVisible((visible) => !visible)}
                type="button"
              >
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                >
                  {isPasswordVisible ? (
                    <>
                      <path
                        d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9.9 5.2A10.7 10.7 0 0112 5c5 0 8.3 4.5 9 7-.3 1.1-1.2 2.5-2.5 3.8M6.2 6.2C3.9 7.6 2.4 9.8 2 12c.7 2.5 4 7 10 7 1.1 0 2.1-.2 3-.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  ) : (
                    <>
                      <path
                        d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"
                        strokeLinejoin="round"
                      />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>

          <button
            aria-busy={isSubmitting}
            aria-label={isSubmitting ? "Signing in" : undefined}
            className="w-full rounded-xl bg-green-800 px-4 py-3.5 font-semibold text-white shadow-sm transition hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? (
              <svg
                aria-hidden="true"
                className="loading-spinner mx-auto"
                viewBox="0 0 24 24"
              >
                <g stroke="currentColor" strokeLinecap="round" strokeWidth="2.5">
                  <path d="M12 6v2" />
                  <path d="M12 6v2" opacity=".85" transform="rotate(45 12 12)" />
                  <path d="M12 6v2" opacity=".7" transform="rotate(90 12 12)" />
                  <path d="M12 6v2" opacity=".55" transform="rotate(135 12 12)" />
                  <path d="M12 6v2" opacity=".4" transform="rotate(180 12 12)" />
                  <path d="M12 6v2" opacity=".3" transform="rotate(225 12 12)" />
                  <path d="M12 6v2" opacity=".2" transform="rotate(270 12 12)" />
                  <path d="M12 6v2" opacity=".1" transform="rotate(315 12 12)" />
                </g>
              </svg>
            ) : (
              "Sign in"
            )}
          </button>
        </form>
      </section>
    </main>
  );
}
