const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const [brands] = await db.query(`
      SELECT
        b.id,
        b.name,
        b.description,
        b.logo,
        b.created_at,
        b.updated_at,
        COUNT(p.id) AS total_products
      FROM brands b
      LEFT JOIN products p
        ON p.brand = b.name
      GROUP BY
        b.id,
        b.name,
        b.description,
        b.logo,
        b.created_at,
        b.updated_at
      ORDER BY b.name ASC
    `);

    res.status(200).json(brands);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
