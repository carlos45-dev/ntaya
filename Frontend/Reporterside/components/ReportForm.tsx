
"use client";

import { useState } from "react";

interface ReportResponse {
  id: number;
  createdAt: string;
  description: string;
  photoUrl: string | null;
  submitted: [number, number];
  corrected: [number, number] | null;
  status: string;
}

export default function ReportForm() {
  const [description, setDescription] = useState("");
  const [coordinates, setCoordinates] =
    useState<[number, number] | null>(null);

  const [photo, setPhoto] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Get reporter's current location
  const getLocation = () => {
    if (!navigator.geolocation) {
      setMessage("Geolocation is not supported.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setCoordinates([latitude, longitude]);
        setMessage("Location captured successfully!");
      },
      () => {
        setMessage("Unable to retrieve your location.");
      }
    );
  };

  // Submit report
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!coordinates) {
      setMessage("Please capture your location first.");
      return;
    }

    setLoading(true);
    setMessage("");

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

      const result: ReportResponse = await response.json();

      setMessage(
        `Report submitted successfully! Report ID: ${result.id}`
      );

      // Reset form
      setDescription("");
      setCoordinates(null);
      setPhoto(null);

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="report-container">
      <h2>Submit a GIS Report</h2>

      <p>
        Report an issue by providing its location,
        description and an optional photograph.
      </p>

      <form onSubmit={handleSubmit}>

        {/* Description */}
        <div className="form-group">
          <label>Report Description</label>

          <textarea
            value={description}
            onChange={(e) =>
              setDescription(e.target.value)
            }
            placeholder="Describe the issue..."
            rows={4}
          />
        </div>

        {/* Location */}
        <div className="form-group">
          <label>Geographical Location</label>

          <button
            type="button"
            onClick={getLocation}
            className="location-btn"
          >
            Capture My Location
          </button>

          {coordinates && (
            <div className="coordinates">
              <p>Latitude: {coordinates[0]}</p>
              <p>Longitude: {coordinates[1]}</p>
            </div>
          )}
        </div>

        {/* Photo upload */}
        <div className="form-group">
          <label>Attach Photograph (Optional)</label>

          <input
            type="file"
            accept="image/*"
            onChange={(e) =>
              setPhoto(e.target.files?.[0] || null)
            }
          />

          {photo && <p>{photo.name}</p>}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="submit-btn"
        >
          {loading ? "Submitting..." : "Submit Report"}
        </button>

      </form>

      {message && (
        <p className="message">{message}</p>
      )}
    </div>
  );
}