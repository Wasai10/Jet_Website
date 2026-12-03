const convert = require("heic-convert");

const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB

const HEIF_BRANDS = new Set([
  "heic",
  "heix",
  "hevc",
  "hevx",
  "heim",
  "heis",
  "hevm",
  "hevs",
  "mif1",
  "msf1",
]);

const ALLOWED_EXTENSION_REGEX = /\.(jpe?g|png|webp|heic|heif)$/i;

const ALLOWED_CLIENT_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
  "application/octet-stream",
  "",
]);

/**
 * Detects actual image format strictly from binary magic bytes.
 * Returns one of: "jpeg" | "png" | "webp" | "heic" | null
 */
function detectImageTypeFromBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }

  // HEIC / HEIF: ISO BMFF container with ftyp box and HEIF/HEIC brand
  if (buffer.toString("ascii", 4, 8) === "ftyp") {
    const majorBrand = buffer.toString("ascii", 8, 12).toLowerCase();
    if (HEIF_BRANDS.has(majorBrand)) {
      return "heic";
    }

    const declaredBoxSize = buffer.readUInt32BE(0);
    const boxEnd = Math.min(
      declaredBoxSize >= 16 ? declaredBoxSize : buffer.length,
      buffer.length,
      64
    );

    for (let offset = 16; offset + 4 <= boxEnd; offset += 4) {
      const compatBrand = buffer.toString("ascii", offset, offset + 4).toLowerCase();
      if (HEIF_BRANDS.has(compatBrand)) {
        return "heic";
      }
    }
  }

  return null;
}

/**
 * Replaces the file extension with .jpg (or appends .jpg if none exists).
 */
function toJpegFilename(originalname = "photo") {
  const clean = String(originalname || "photo").trim() || "photo";
  if (/\.[^./\\]+$/.test(clean)) {
    return clean.replace(/\.[^./\\]+$/, ".jpg");
  }
  return `${clean}.jpg`;
}

/**
 * Quick pre-filter for Multer before full magic-byte verification.
 * Allows declared supported MIME types, or octet-stream/empty MIME when filename ends with a supported extension
 * (common on Windows/Chrome/Android when selecting .heic/.heif files).
 */
function isCandidateImageUpload(file) {
  const mime = (file.mimetype || "").toLowerCase().trim();
  const hasAllowedExt = ALLOWED_EXTENSION_REGEX.test(file.originalname || "");

  if (
    mime === "image/jpeg" ||
    mime === "image/jpg" ||
    mime === "image/png" ||
    mime === "image/webp" ||
    mime === "image/heic" ||
    mime === "image/heif" ||
    mime === "image/heic-sequence" ||
    mime === "image/heif-sequence"
  ) {
    return true;
  }

  if ((mime === "" || mime === "application/octet-stream") && hasAllowedExt) {
    return true;
  }

  return false;
}

/**
 * Validates actual file size & binary signature, and converts HEIC/HEIF buffers to high-quality JPEG.
 * Leaves JPEG, PNG, and WEBP buffers completely untouched.
 */
async function validateAndPrepareImage(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    const err = new Error("An image file is required.");
    err.statusCode = 400;
    throw err;
  }

  if (file.buffer.length > MAX_IMAGE_BYTES) {
    const err = new Error("Image file is too large. Maximum allowed size is 20 MB.");
    err.statusCode = 400;
    throw err;
  }

  const detectedType = detectImageTypeFromBuffer(file.buffer);
  if (!detectedType) {
    const err = new Error(
      "Unsupported or invalid image file. Please upload a valid JPG, PNG, WEBP, HEIC, or HEIF image."
    );
    err.statusCode = 400;
    throw err;
  }

  // Keep JPEG, PNG, and WEBP untouched — no unnecessary conversion
  if (detectedType === "jpeg" || detectedType === "png" || detectedType === "webp") {
    const canonicalMime =
      detectedType === "jpeg"
        ? "image/jpeg"
        : detectedType === "png"
          ? "image/png"
          : "image/webp";

    return {
      buffer: file.buffer,
      mimetype: canonicalMime,
      originalname: file.originalname,
      size: file.buffer.length,
      detectedType,
      convertedFromHeic: false,
    };
  }

  // Convert HEIC/HEIF -> high-quality JPEG (0.92 preserves visual quality cleanly)
  try {
    const outputBuffer = await convert({
      buffer: file.buffer,
      format: "JPEG",
      quality: 0.92,
    });

    const jpegBuffer = Buffer.isBuffer(outputBuffer)
      ? outputBuffer
      : Buffer.from(outputBuffer);

    if (detectImageTypeFromBuffer(jpegBuffer) !== "jpeg") {
      throw new Error("Converted output is not a valid JPEG image.");
    }

    return {
      buffer: jpegBuffer,
      mimetype: "image/jpeg",
      originalname: toJpegFilename(file.originalname),
      size: jpegBuffer.length,
      detectedType: "jpeg",
      convertedFromHeic: true,
    };
  } catch (conversionErr) {
    const err = new Error(
      `Failed to convert HEIC/HEIF image to JPEG. Please ensure the file is a valid HEIC/HEIF photo and try again. (${conversionErr.message || "conversion error"})`
    );
    err.statusCode = 422;
    throw err;
  }
}

module.exports = {
  MAX_IMAGE_BYTES,
  ALLOWED_CLIENT_MIMES,
  detectImageTypeFromBuffer,
  toJpegFilename,
  isCandidateImageUpload,
  validateAndPrepareImage,
};
