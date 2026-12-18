const express = require("express");
const db = require("../config/db");

const router = express.Router();

// Add New Category
router.post("/", async (req, res, next) => {
  try {
    const { name, description = "" } = req.body || {};

    // Validate Category Name
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
      return res.status(400).json({
        message: "Invalid category name",
      });
    }

    // Validate Description
    if (typeof description !== "string" || description.length > 2000) {
      return res.status(400).json({
        message: "Invalid category description",
      });
    }

    // Insert Category
    const [result] = await db.execute(
      `INSERT INTO categories (name, description)
       VALUES (?, ?)`,
      [name.trim(), description.trim()],
    );

    return res.status(201).json({
      message: "Category added successfully",
      id: result.insertId,
    });
  } catch (error) {
    // Prevent Duplicate Categories
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Category already exists",
      });
    }

    next(error);
  }
});

// Edit Category API
router.put("/:id", async (req, res, next) => {
  let connection;

  try {
    const id = Number(req.params.id);
    const { name, description = "" } = req.body || {};

    // Validate Category ID
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid category ID",
      });
    }

    // Validate Category Name
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
      return res.status(400).json({
        message: "Invalid category name",
      });
    }

    // Validate Description
    if (typeof description !== "string" || description.length > 2000) {
      return res.status(400).json({
        message: "Invalid category description",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Find Existing Category
    const [categories] = await connection.execute(
      "SELECT name FROM categories WHERE id = ? FOR UPDATE",
      [id],
    );

    if (categories.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Category not found",
      });
    }

    const newName = name.trim();

    // Update Category
    await connection.execute(
      `UPDATE categories
       SET name = ?, description = ?
       WHERE id = ?`,
      [newName, description.trim(), id],
    );

    await connection.commit();

    return res.status(200).json({
      message: "Category updated successfully",
      id: id,
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Category already exists",
      });
    }

    next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// Delete Category API
router.delete("/:id", async (req, res, next) => {
  let connection;

  try {
    const id = Number(req.params.id);

    // Validate Category ID
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid category ID",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Find Category
    const [categories] = await connection.execute(
      "SELECT name FROM categories WHERE id = ? FOR UPDATE",
      [id],
    );

    if (categories.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Category not found",
      });
    }

    const categoryName = categories[0].name;

    // Check Related Products
    const [products] = await connection.execute(
      "SELECT COUNT(*) AS total FROM products WHERE category = ?",
      [categoryName],
    );

    if (Number(products[0].total) > 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "Cannot delete category containing products",
      });
    }

    // Delete Empty Category
    await connection.execute("DELETE FROM categories WHERE id = ?", [id]);

    await connection.commit();

    return res.status(200).json({
      message: "Category deleted successfully",
      id: id,
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        message: "Cannot delete category containing products",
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
