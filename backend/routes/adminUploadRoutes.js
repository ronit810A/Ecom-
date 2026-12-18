const express = require("express");
const path = require("path");
const sharp = require("sharp");

const upload = require("../middleware/upload");

const {
  getImageExtension,
  generateFilename,
} = require("../middleware/imageUtils");

const router = express.Router();

// Product Image Upload API
router.post("/product", (req, res, next) => {
  upload.single("image")(req, res, async (error) => {
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please select an image",
      });
    }

    // Check Image Signature
    const extension = getImageExtension(req.file.buffer);

    if (!extension) {
      return res.status(400).json({
        message: "Invalid image file",
      });
    }

    // Generate Unique Filename
    const filename = generateFilename("webp");

    const filePath = path.join(__dirname, "../uploads/products", filename);

    // Decode and Validate Image
    let imageBuffer;

    try {
      imageBuffer = await sharp(req.file.buffer, {
        limitInputPixels: 25000000,
        failOn: "error",
      })
        .rotate()
        .resize({
          width: 2000,
          height: 2000,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer();
    } catch {
      return res.status(400).json({
        message: "Invalid or corrupted image",
      });
    }

    // Save Image
    try {
      await require("fs/promises").writeFile(filePath, imageBuffer, {
        flag: "wx",
      });

      return res.status(201).json({
        message: "Image uploaded successfully",
        image: `/uploads/products/${filename}`,
      });
    } catch (error) {
      next(error);
    }
  });
});

// Brand Logo Upload API
router.post("/brand", (req, res, next) => {
  upload.single("image")(req, res, async (error) => {
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please select a brand logo",
      });
    }

    // Check Image Signature
    const extension = getImageExtension(req.file.buffer);

    if (!extension) {
      return res.status(400).json({
        message: "Invalid logo file",
      });
    }

    // Generate Unique Filename
    const filename = generateFilename("webp");

    const filePath = path.join(__dirname, "../uploads/brands", filename);

    // Decode and Resize Logo
    let imageBuffer;

    try {
      imageBuffer = await sharp(req.file.buffer, {
        limitInputPixels: 25000000,
        failOn: "error",
      })
        .rotate()
        .resize({
          width: 400,
          height: 400,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 90 })
        .toBuffer();
    } catch {
      return res.status(400).json({
        message: "Invalid or corrupted logo",
      });
    }

    // Save Brand Logo
    try {
      await require("fs/promises").writeFile(filePath, imageBuffer, {
        flag: "wx",
      });

      return res.status(201).json({
        message: "Brand logo uploaded successfully",
        image: `/uploads/brands/${filename}`,
      });
    } catch (error) {
      next(error);
    }
  });
});

module.exports = router;
