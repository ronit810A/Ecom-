const express = require("express");
const db = require("../config/db");

const router = express.Router();

// Get All Products
router.get("/", async (req, res) => {
    const [products] = await db.query("SELECT * FROM products");
    res.json(products);
});

module.exports = router;