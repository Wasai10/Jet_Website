const multer = require("multer");
const { cloudinary, isConfigured } = require("../configs/cloudinary");
const {
  MAX_IMAGE_BYTES,
  isCandidateImageUpload,
  validateAndPrepareImage,
} = require("../utils/imageProcessor");

// Store file in memory so we can inspect/convert (for HEIC/HEIF) and stream to Cloudinary
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!isCandidateImageUpload(file)) {
      const err = new Error(
        "Unsupported image format. Please upload a JPG, PNG, WEBP, HEIC, or HEIF image."
      );
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

const rawSingleUpload = upload.single("image");

/**
 * Parses multipart upload and returns clean 400 JSON errors for size/format failures.
 */
const parseUpload = (req, res, next) => {
  rawSingleUpload(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          error: "Image file is too large. Maximum allowed size is 20 MB.",
        });
      }
      return res.status(400).json({ error: err.message });
    }

    return res.status(err.statusCode || 400).json({
      error: err.message || "Failed to process uploaded file.",
    });
  });
};

/**
 * Validates actual file magic bytes and converts HEIC/HEIF buffers to JPEG before Cloudinary upload.
 * Leaves JPG, PNG, and WEBP buffers untouched.
 */
const processGalleryImage = async (req, res, next) => {
  if (!req.file) return next();

  try {
    const prepared = await validateAndPrepareImage(req.file);
    req.file.buffer = prepared.buffer;
    req.file.mimetype = prepared.mimetype;
    req.file.originalname = prepared.originalname;
    req.file.size = prepared.size;
    req.file.convertedFromHeic = prepared.convertedFromHeic;
    next();
  } catch (error) {
    return res.status(error.statusCode || 400).json({
      error: error.message || "Failed to process uploaded image.",
    });
  }
};

/**
 * Streams req.file.buffer to Cloudinary and attaches the result to req.cloudinary.
 * Must run AFTER multer and processGalleryImage.
 */
const uploadToCloudinary = async (req, res, next) => {
  if (!req.file) return next();
  if (!isConfigured()) {
    return res.status(500).json({
      error:
        "Cloudinary is not configured. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or CLOUDINARY_URL) to Backend/.env",
    });
  }

  try {
    const uploadOptions = {
      folder: "jet_gallery",
      resource_type: "image",
      ...(req.file.convertedFromHeic ? { format: "jpg" } : {}),
    };

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(req.file.buffer);
    });

    req.cloudinary = result;
    next();
  } catch (error) {
    return res.status(502).json({
      error: `Failed to upload image to cloud storage: ${error.message || "Please try again."}`,
    });
  }
};

module.exports = {
  parseUpload,
  processGalleryImage,
  uploadToCloudinary,
  cloudinary,
};
