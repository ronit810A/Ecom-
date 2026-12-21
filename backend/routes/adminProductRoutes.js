
const express = require("express");
const db = require("../config/db");
const { editStock } = require("../inventory");
const path = require("path");
const fs = require("fs/promises");

const router = express.Router();

// ========================================
// Validate Category
// ========================================

async function isValidCategory(category) {
  const [rows] = await db.execute(
    "SELECT id FROM categories WHERE name = ?",
    [category.trim()]
  );

  return rows.length > 0;
}

// ========================================
// Validate Brand
// ========================================

async function isValidBrand(brand) {
  const [rows] = await db.execute(
    "SELECT id FROM brands WHERE name = ?",
    [brand.trim()]
  );

  return rows.length > 0;
}

// ========================================
// Add Product API
// ========================================

router.post("/", async (req, res, next) => {
  try {
    const {
      name,
      description = "",
      features = "",
      image = null,
      price,
      sale = null,
      category,
      brand,
      stock,
    } = req.body || {};

    // Validate Product Data

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 255 ||
      typeof category !== "string" ||
      !category.trim() ||
      category.trim().length > 100 ||
      typeof brand !== "string" ||
      !brand.trim() ||
      brand.trim().length > 100 ||
      typeof description !== "string" ||
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price <= 0 ||
      price > 99999999.99 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      stock > 2147483647
    ) {
      return res.status(400).json({
        message: "Invalid product details",
      });
    }

    // Validate Sale Price

    if (
      sale !== null &&
      (typeof sale !== "number" ||
        !Number.isFinite(sale) ||
        sale <= 0 ||
        sale > price)
    ) {
      return res.status(400).json({
        message: "Invalid sale price",
      });
    }

    // Product Features Validation

    if (
      typeof features !== "string" ||
      features.length > 5000
    ) {
      return res.status(400).json({
        message: "Invalid product features",
      });
    }

    // Convert Features into Array

    const featureList = features
      .split(/\r?\n/)
      .map((feature) => feature.trim())
      .filter(Boolean);

    // Product Image Validation

    if (image !== null) {
      if (
        typeof image !== "string" ||
        !/^\/uploads\/products\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/.test(
          image
        )
      ) {
        return res.status(400).json({
          message: "Invalid product image",
        });
      }

      const imagePath = path.join(
        __dirname,
        "../uploads/products",
        path.basename(image)
      );

      try {
        const file = await fs.stat(imagePath);

        if (!file.isFile()) {
          return res.status(400).json({
            message: "Invalid image file",
          });
        }
      } catch (error) {
        if (error.code === "ENOENT") {
          return res.status(400).json({
            message: "Uploaded image not found",
          });
        }

        throw error;
      }
    }

    // Validate Category

    if (!(await isValidCategory(category))) {
      return res.status(400).json({
        message: "Selected category does not exist",
      });
    }

    // Validate Brand

    if (!(await isValidBrand(brand))) {
      return res.status(400).json({
        message: "Selected brand does not exist",
      });
    }

    // Discount Calculation

    const finalPrice = sale ?? price;

    const oldPrice = sale !== null ? price : null;

    const discount =
      sale !== null
        ? Math.round((1 - sale / price) * 100)
        : 0;

    // Insert Product into MySQL

    const [result] = await db.execute(
      `INSERT INTO products
      (
        name,
        description,
        price,
        old_price,
        discount,
        category,
        brand,
        stock,
        section,
        features,
        image
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        description,
        finalPrice,
        oldPrice,
        discount,
        category.trim(),
        brand.trim(),
        stock,
        "products",
        JSON.stringify(featureList),
        image,
      ]
    );

    return res.status(201).json({
      message: "Product added successfully",
      id: result.insertId,
    });

  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        message:
          "Selected category or brand does not exist",
      });
    }

    next(error);
  }
});

// ========================================
// Update Product API
// ========================================

router.put("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    // Validate Product ID

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    // Check Existing Product

    const [products] = await db.execute(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );

    if (products.length === 0) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    const existingProduct = products[0];

    // Receive Updated Product Details

    const {
      name,
      description = "",
      features = "",
      image = null,
      price,
      sale = null,
      category,
      brand,
      stock,
    } = req.body || {};

    // Validate Product Details

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 255 ||
      typeof description !== "string" ||
      typeof category !== "string" ||
      !category.trim() ||
      category.trim().length > 100 ||
      typeof brand !== "string" ||
      !brand.trim() ||
      brand.trim().length > 100 ||
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price <= 0 ||
      price > 99999999.99 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      stock > 2147483647
    ) {
      return res.status(400).json({
        message: "Invalid product details",
      });
    }

    // Validate Sale Price

    if (
      sale !== null &&
      (typeof sale !== "number" ||
        !Number.isFinite(sale) ||
        sale <= 0 ||
        sale > price)
    ) {
      return res.status(400).json({
        message: "Invalid sale price",
      });
    }

    // Validate Product Features

    if (
      typeof features !== "string" ||
      features.length > 5000
    ) {
      return res.status(400).json({
        message: "Invalid product features",
      });
    }

    // Convert Features into Array

    const featureList = features
      .split(/\r?\n/)
      .map((feature) => feature.trim())
      .filter(Boolean);

    // Product Image Validation

    if (
      image !== null &&
      image !== existingProduct.image
    ) {
      if (
        typeof image !== "string" ||
        !/^\/uploads\/products\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/.test(
          image
        )
      ) {
        return res.status(400).json({
          message: "Invalid product image",
        });
      }

      const imagePath = path.join(
        __dirname,
        "../uploads/products",
        path.basename(image)
      );

      try {
        const file = await fs.stat(imagePath);

        if (!file.isFile()) {
          return res.status(400).json({
            message: "Invalid image file",
          });
        }
      } catch (error) {
        if (error.code === "ENOENT") {
          return res.status(400).json({
            message: "Uploaded image not found",
          });
        }

        throw error;
      }
    }

    // Validate Category

    if (!(await isValidCategory(category))) {
      return res.status(400).json({
        message: "Selected category does not exist",
      });
    }

    // Validate Brand

    if (!(await isValidBrand(brand))) {
      return res.status(400).json({
        message: "Selected brand does not exist",
      });
    }

    // Updated Price and Discount Calculation

    const finalPrice = sale ?? price;

    const oldPrice = sale !== null ? price : null;

    const discount =
      sale !== null
        ? Math.round((1 - sale / price) * 100)
        : 0;

    // Update Product in MySQL

    await editStock(
      id,
      req.user.id,
      stock,
      req.body.expectedStock ?? existingProduct.stock,
      (conn) => conn.execute(
      `UPDATE products SET
        name = ?,
        description = ?,
        price = ?,
        old_price = ?,
        discount = ?,
        category = ?,
        brand = ?,
        features = ?,
        image = ?
      WHERE id = ?`,
      [
        name.trim(),
        description,
        finalPrice,
        oldPrice,
        discount,
        category.trim(),
        brand.trim(),
        JSON.stringify(featureList),
        image,
        id,
      ]
      )
    );

    // Success Response

    return res.status(200).json({
      message: "Product updated successfully",
      id: id,
    });

  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        message:
          "Selected category or brand does not exist",
      });
    }

    next(error);
  }
});

// ========================================
// Delete Product API
// ========================================

router.delete("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    // Validate Product ID

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    // The pending_product_id foreign key also protects against a concurrent order.
    const [pending] = await db.execute(
      "SELECT id FROM inventory_movements WHERE pending_product_id=? LIMIT 1",[id]);
    if (pending.length) return res.status(409).json({
      message: "Cannot delete a product while an order may still be cancelled.",
    });

    const [result] = await db.execute(
      "DELETE FROM products WHERE id = ?",
      [id]
    );

    // Check Product Exists

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    // Success Response

    return res.status(200).json({
      message: "Product deleted successfully",
      id: id,
    });

  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2")
      return res.status(409).json({ message: "Product is required by an active order." });
    next(error);
  }
});

// ========================================
// Update Product Stock API
// ========================================

router.put("/:id/stock", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const { stock } = req.body || {};

    // Validate Product ID

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    // Validate Stock Quantity

    if (
      !Number.isInteger(stock) ||
      stock < 0 ||
      stock > 2147483647
    ) {
      return res.status(400).json({
        message: "Invalid stock quantity",
      });
    }

    await editStock(id, req.user.id, stock, req.body.expectedStock);

    // Success Response

    return res.status(200).json({
      message: "Stock updated successfully",
      id: id,
      stock: stock,
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
