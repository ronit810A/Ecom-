const express = require("express");
const db = require("../config/db");

const router = express.Router();

// Get All Categories
router.get("/", async (req, res, next) => {
  try {
    const [categories] = await db.query(`
      SELECT
        c.id,
        c.name,
        c.description,
        c.created_at,
        c.updated_at,
        COUNT(p.id) AS total_products
      FROM categories c
      LEFT JOIN products p
        ON p.category = c.name
      GROUP BY
        c.id,
        c.name,
        c.description,
        c.created_at,
        c.updated_at
      ORDER BY c.name ASC
    `);

    res.status(200).json(categories);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
