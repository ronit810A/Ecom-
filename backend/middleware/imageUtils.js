const crypto = require("crypto");

// Check Image File Signature
function getImageExtension(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG
  if (buffer.subarray(0, 3).equals(
    Buffer.from([0xff, 0xd8, 0xff])
  )) {
    return "jpg";
  }

  // PNG
  if (buffer.subarray(0, 8).equals(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  )) {
    return "png";
  }

  // WebP
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

// Generate Unique Filename
function generateFilename(extension) {
  return `${crypto.randomUUID()}.${extension}`;
}

module.exports = {
  getImageExtension,
  generateFilename,
};