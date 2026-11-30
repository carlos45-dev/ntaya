"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ImageUp, MapPin, X } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ReportForm() {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [coordinates, setCoordinates] =
    useState<[number, number] | null>(null);

  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Return home after showing the success mark.
  useEffect(() => {
    if (!submitted) return;
    const timer = setTimeout(() => router.replace("/"), 2500);
    return () => clearTimeout(timer);
  }, [submitted, router]);

  const showMessage = (text: string, error = false) => {
    setMessage(text);
    setIsError(error);
  };

  // Set or clear the selected photo
  const choosePhoto = (file: File | null) => {
    if (file && !file.type.startsWith("image/")) {
      showMessage("Please choose an image file.", true);
      return;
    }

    if (preview) URL.revokeObjectURL(preview);
    setPhoto(file);
    setPreview(file ? URL.createObjectURL(file) : null);
    showMessage("");

    // Lets the same file be chosen again after removing it
    if (!file && fileInput.current) fileInput.current.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (loading) return;
    const file = e.dataTransfer.files[0];
    if (file) choosePhoto(file);
  };

  // Get reporter's current location
  const getLocation = () => {
    if (!navigator.geolocation) {
      showMessage("Geolocation is not supported.", true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setCoordinates([latitude, longitude]);
        showMessage("Location captured successfully!");
      },
      () => {
        showMessage("Unable to retrieve your location.", true);
      }
    );
  };

  // Submit report
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!coordinates) {
      showMessage("Please capture your location first.", true);
      return;
    }

    setLoading(true);
    showMessage("");

    try {
      const formData = new FormData();

      formData.append("description", description);
      formData.append("latitude", String(coordinates[0]));
      formData.append("longitude", String(coordinates[1]));

      if (photo) {
        formData.append("photo", photo);
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/reports`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error("Failed to submit report.");
      }

      // Reset form
      setDescription("");
      setCoordinates(null);
      choosePhoto(null);
      setSubmitted(true);
    } catch (error) {
      showMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong.",
        true
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center bg-white px-4 py-10">
      <div className="mx-auto w-full max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl sm:p-10">
        <h2 className="border-b border-[#264213]/15 pb-6 text-center text-3xl font-bold tracking-tight text-[#264213]">
          Submit your report
        </h2>

        <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-2">
          {/* Left: photo upload */}
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-gray-700">
              Attach Photograph 
            </span>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setDragging(false);
                }
              }}
              onDrop={handleDrop}
              className="relative flex min-h-80 flex-1 flex-col"
            >
              <label
                className={`flex flex-1 cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-6 text-center transition-colors focus-within:ring-2 focus-within:ring-[#264213] ${
                  dragging
                    ? "border-[#264213] bg-[#eaf0e6]"
                    : "border-[#264213]/30 bg-gray-50 hover:border-[#264213]/60"
                }`}
              >
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  disabled={loading}
                  className="sr-only"
                  onChange={(e) => choosePhoto(e.target.files?.[0] || null)}
                />

                {photo && preview ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preview}
                      alt="Selected photo"
                      className="max-h-56 max-w-full rounded-lg object-contain"
                    />
                    <span className="max-w-full break-all text-sm text-gray-600">
                      {photo.name} ({(photo.size / 1024 / 1024).toFixed(1)} MB)
                    </span>
                  </>
                ) : (
                  <>
                    <ImageUp size={40} className="text-[#264213]" aria-hidden="true" />
                    <span className="text-gray-700">Drag your photo here to upload</span>
                    <span className="rounded-lg bg-[#264213] px-6 py-2.5 text-sm font-medium text-white">
                      Choose File
                    </span>
                  </>
                )}
              </label>

              {photo && (
                <button
                  type="button"
                  onClick={() => choosePhoto(null)}
                  disabled={loading}
                  aria-label="Remove photo"
                  className="absolute right-3 top-3 rounded-full border border-gray-200 bg-white p-2 text-gray-600 hover:text-red-700"
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>

          {/* Right: description, location and submit */}
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <label htmlFor="description" className="text-sm font-semibold text-gray-700">
                Report Description
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue..."
                rows={5}
                className="w-full resize-y rounded-xl border border-gray-300 bg-white p-4 text-gray-800 outline-none focus:border-[#264213] focus:ring-1 focus:ring-[#264213]"
              />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-gray-700">
                Geographical Location
              </span>
              <button
                type="button"
                onClick={getLocation}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#264213] bg-white px-4 py-3 text-sm font-medium text-[#264213] transition-colors hover:bg-[#eaf0e6]"
              >
                <MapPin size={18} aria-hidden="true" />
                Capture My Location
              </button>

              {coordinates && (
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-50 p-4 text-sm text-gray-700">
                  <p>Latitude: {coordinates[0].toFixed(6)}</p>
                  <p>Longitude: {coordinates[1].toFixed(6)}</p>
                </div>
              )}
            </div>

            <div className="mt-auto flex flex-col gap-3">
              {message && (
                <p
                  role={isError ? "alert" : "status"}
                  className={`text-sm ${isError ? "text-red-700" : "text-[#264213]"}`}
                >
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                aria-label={loading ? "Submitting report" : undefined}
                className="flex h-13 items-center justify-center rounded-full bg-[#264213] text-sm font-medium text-white transition hover:bg-[#1b300d] disabled:cursor-wait"
              >
                {loading ? <Spinner /> : "Submit Report"}
              </button>
            </div>
          </div>
        </form>
      </div>

      <AnimatePresence>{submitted && <SuccessMark />}</AnimatePresence>
    </div>
  );
}

// Apple-style loading spinner: 12 fading bars
function Spinner() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6 animate-spin"
      style={{ animationTimingFunction: "steps(12)" }}
      aria-hidden="true"
    >
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          key={i}
          x="11"
          y="1.5"
          width="2"
          height="6"
          rx="1"
          fill="currentColor"
          opacity={(i + 1) / 12}
          transform={`rotate(${i * 30} 12 12)`}
        />
      ))}
    </svg>
  );
}

// Animated tick shown in the centre of the screen
function SuccessMark() {
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex w-full max-w-sm flex-col items-center gap-5 rounded-2xl bg-white p-10 shadow-2xl"
      >
        <motion.svg
          viewBox="0 0 100 100"
          className="h-32 w-32 text-[#264213]"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ scale: 0.6 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 14 }}
          aria-hidden="true"
        >
          <motion.circle
            cx="50"
            cy="50"
            r="45"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
          <motion.path
            d="M30 52 L44 66 L71 37"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.5, ease: "easeOut" }}
          />
        </motion.svg>
        <p className="text-2xl font-semibold text-[#264213]">Report submitted</p>
      </motion.div>
    </motion.div>
  );
}