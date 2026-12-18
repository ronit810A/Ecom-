const multer = require("multer");

// Temporary Image Storage
const storage = multer.memoryStorage();

// Allowed Image Types
const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// File Type Validation
const fileFilter = (req, file, cb) => {
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPEG, PNG and WebP images are allowed"));
  }
};

// Multer Configuration
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

module.exports = upload;