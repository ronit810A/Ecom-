
const express = require("express");
const db = require("../config/db");
const path = require("path");
const fs = require("fs/promises");

const router = express.Router();

// ========================================
// Brand Logo Validation
// ========================================

async function isValidBrandLogo(logo) {
  if (logo === null) {
    return true;
  }

  if (
    typeof logo !== "string" ||
    !/^\/uploads\/brands\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/.test(
      logo,
    )
  ) {
    return false;
  }

  const filePath = path.join(
    __dirname,
    "../uploads/brands",
    path.basename(logo),
  );

  try {
    const file = await fs.stat(filePath);
    return file.isFile();
  } catch (error) {
    if (error.code === "ENOENT") {
      return false;
    }

    throw error;
  }
}

// ========================================
// Add Brand API
// ========================================

router.post("/", async (req, res, next) => {
  try {
    const {
      name,
      description = "",
      logo = null,
    } = req.body || {};

    // Validate Brand Name
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Invalid brand name",
      });
    }

    // Validate Description
    if (
      typeof description !== "string" ||
      description.length > 2000
    ) {
      return res.status(400).json({
        message: "Invalid brand description",
      });
    }

    // Validate Brand Logo
    if (!(await isValidBrandLogo(logo))) {
      return res.status(400).json({
        message: "Invalid brand logo",
      });
    }

    // Insert Brand
    const [result] = await db.execute(
      `INSERT INTO brands
      (name, description, logo)
      VALUES (?, ?, ?)`,
      [name.trim(), description.trim(), logo],
    );

    return res.status(201).json({
      message: "Brand added successfully",
      id: result.insertId,
    });

  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Brand already exists",
      });
    }

    next(error);
  }
});

// ========================================
// Edit Brand API
// ========================================

router.put("/:id", async (req, res, next) => {
  let connection;

  try {
    const id = Number(req.params.id);

    const {
      name,
      description = "",
      logo,
    } = req.body || {};

    // Validate Brand ID
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid brand ID",
      });
    }

    // Validate Brand Name
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Invalid brand name",
      });
    }

    // Validate Description
    if (
      typeof description !== "string" ||
      description.length > 2000
    ) {
      return res.status(400).json({
        message: "Invalid brand description",
      });
    }

    // Validate New Logo
    if (
      logo !== undefined &&
      !(await isValidBrandLogo(logo))
    ) {
      return res.status(400).json({
        message: "Invalid brand logo",
      });
    }

    // Start Database Transaction
    connection = await db.getConnection();

    await connection.beginTransaction();

    // Get Existing Brand
    const [brands] = await connection.execute(
      "SELECT name, logo FROM brands WHERE id = ? FOR UPDATE",
      [id],
    );

    if (brands.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Brand not found",
      });
    }

    const newName = name.trim();

    // Preserve Existing Logo
    const finalLogo =
      logo === undefined ? brands[0].logo : logo;

    // Update Brand
    await connection.execute(
      `UPDATE brands
       SET name = ?, description = ?, logo = ?
       WHERE id = ?`,
      [
        newName,
        description.trim(),
        finalLogo,
        id,
      ],
    );

    // Product brand names are automatically updated
    // by MySQL Foreign Key ON UPDATE CASCADE.

    // Commit Transaction
    await connection.commit();

    return res.status(200).json({
      message: "Brand updated successfully",
      id: id,
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Brand already exists",
      });
    }

    next(error);

  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// ========================================
// Delete Brand API
// ========================================

router.delete("/:id", async (req, res, next) => {
  let connection;

  try {
    const id = Number(req.params.id);

    // Validate Brand ID
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid brand ID",
      });
    }

    // Start Database Transaction
    connection = await db.getConnection();

    await connection.beginTransaction();

    // Get Existing Brand
    const [brands] = await connection.execute(
      "SELECT name FROM brands WHERE id = ? FOR UPDATE",
      [id],
    );

    if (brands.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Brand not found",
      });
    }

    const brandName = brands[0].name;

    // Check Assigned Products
    const [products] = await connection.execute(
      "SELECT COUNT(*) AS total FROM products WHERE brand = ?",
      [brandName],
    );

    // Prevent Deleting Brand Containing Products
    if (Number(products[0].total) > 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "Cannot delete brand containing products",
      });
    }

    // Delete Brand
    await connection.execute(
      "DELETE FROM brands WHERE id = ?",
      [id],
    );

    // Commit Transaction
    await connection.commit();

    return res.status(200).json({
      message: "Brand deleted successfully",
      id: id,
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        message: "Cannot delete brand containing products",
      });
    }

    next(error);

  } finally {
    if (connection) {
      connection.release();
    }
  }
});

module.exports = router;
