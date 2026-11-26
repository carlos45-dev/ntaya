import express from "express";
import cors from "cors";
import { createClient } from "@supabase/supabase-js";
import { v2 as cloudinary } from "cloudinary";
import multer from "multer";

const {
  SUPABASE_URL,
  SUPABASE_SECRET_KEY,
  FRONTEND_ORIGIN,
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  PORT = 4000,
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be configured");
}

const cloudinaryConfigured = Boolean(
  CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET
);
if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
}

// The secret key skips row security, so it must stay on this server
const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const supportedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const uploadPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    if (!supportedImageTypes.has(file.mimetype)) {
      const error = new Error("Only JPEG, PNG, and WebP photos are supported");
      error.code = "UNSUPPORTED_IMAGE_TYPE";
      callback(error);
      return;
    }

    callback(null, true);
  },
}).single("photo");

const app = express();
app.use(cors({ origin: FRONTEND_ORIGIN?.split(",").map((origin) => origin.trim()) }));
app.use(express.json());

// Lets the request through only for a signed-in admin
async function requireAdmin(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Sign in first" });

  const { data, error } = await supabase.auth.getUser(token);
  if (error) return res.status(401).json({ error: "Invalid or expired sign-in" });
  if (!data.user || data.user.app_metadata?.role !== "admin") {
    return res.status(403).json({ error: "Admins only" });
  }
  next();
}

// A valid [latitude, longitude] pair
function isPosition(p) {
  return (
    Array.isArray(p) &&
    p.length === 2 &&
    p.every(Number.isFinite) &&
    Math.abs(p[0]) <= 90 &&
    Math.abs(p[1]) <= 180
  );
}

function parseCoordinate(value) {
  if (typeof value === "string" && value.trim() !== "") {
    return Number(value);
  }
  return value;
}

function uploadToCloudinary(file) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: "ntaya/reports", resource_type: "image" },
        (error, result) => {
          if (error) {
            reject(error);
          } else if (!result?.secure_url || !result.public_id) {
            reject(new Error("Cloudinary returned incomplete photo details"));
          } else {
            resolve(result);
          }
        }
      )
      .end(file.buffer);
  });
}

// Database row -> the shape the front-end uses
function toReport(row) {
  return {
    id: row.id,
    createdAt: row.created_at.slice(0, 10),
    description: row.description,
    photoUrl: row.photo_url,
    submitted: [row.submitted_lat, row.submitted_lng],
    corrected:
      row.corrected_lat === null ? null : [row.corrected_lat, row.corrected_lng],
    status: row.status,
  };
}

// Reporter: submit a report
app.post("/reports", uploadPhoto, async (req, res) => {
  const { description = "", latitude, longitude } = req.body ?? {};
  const position = [parseCoordinate(latitude), parseCoordinate(longitude)];

  if (!isPosition(position)) {
    return res.status(400).json({ error: "latitude and longitude must be valid numbers" });
  }
  if (typeof description !== "string") {
    return res.status(400).json({ error: "description must be text" });
  }
  if (req.file && !cloudinaryConfigured) {
    return res.status(503).json({ error: "Photo uploads are not configured on the server" });
  }

  const uploadedPhoto = req.file ? await uploadToCloudinary(req.file) : null;
  const { data, error } = await supabase
    .from("reports")
    .insert({
      description,
      photo_url: uploadedPhoto?.secure_url ?? null,
      submitted_lat: position[0],
      submitted_lng: position[1],
    })
    .select()
    .single();
  if (error) {
    if (uploadedPhoto) {
      try {
        await cloudinary.uploader.destroy(uploadedPhoto.public_id, {
          resource_type: "image",
        });
      } catch (cleanupError) {
        console.error("Could not remove the photo after the report insert failed", cleanupError);
      }
    }
    throw error;
  }

  res.status(201).json(toReport(data));
});

// Admin: list reports
app.get("/reports", requireAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from("reports")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });
  if (error) throw error;

  res.json(data.map(toReport));
});

// Admin: save the corrected location and status
app.patch("/reports/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { corrected, status } = req.body ?? {};

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "id must be a whole number" });
  }
  if (corrected !== null && !isPosition(corrected)) {
    return res.status(400).json({ error: "corrected must be [latitude, longitude] or null" });
  }
  if (!["Pending", "Verified", "Rejected"].includes(status)) {
    return res.status(400).json({ error: "status must be Pending, Verified or Rejected" });
  }

  const { data, error } = await supabase
    .from("reports")
    .update({
      corrected_lat: corrected?.[0] ?? null,
      corrected_lng: corrected?.[1] ?? null,
      status,
    })
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) throw error;
  if (!data) return res.status(404).json({ error: "Report not found" });

  res.json(toReport(data));
});

// Anything that goes wrong ends up here
app.use((error, req, res, next) => {
  console.error(error);
  const isMulterError = error instanceof multer.MulterError;
  const isRequestError = [
    "entity.parse.failed",
    "entity.too.large",
    "request.aborted",
    "request.size.invalid",
  ].includes(error.type) || isMulterError || error.code === "UNSUPPORTED_IMAGE_TYPE";
  const status =
    error.code === "LIMIT_FILE_SIZE"
      ? 413
      : isRequestError
        ? 400
        : 500;
  const message =
    error.type === "entity.parse.failed"
      ? "Request body must be valid JSON"
      : error.type === "entity.too.large"
        ? "Request body too large"
        : error.code === "LIMIT_FILE_SIZE"
          ? "Photo must be 5 MB or smaller"
          : error.code === "UNSUPPORTED_IMAGE_TYPE"
            ? "Photo must be a JPEG, PNG, or WebP image"
            : error.code === "LIMIT_UNEXPECTED_FILE"
              ? "Upload one image using the photo field"
              : status < 500
                ? "Invalid request"
                : "Server error";

  res.status(status).json({ error: message });
});

app.listen(PORT, () => console.log(`API running on port ${PORT}`));
