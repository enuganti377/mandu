
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

// Add a store
router.post("/", async (req, res) => {
  try {
    const { name, location } = req.body;

    if (!name) {
      return res.status(400).json({
        message: "Store name is required",
      });
    }

    const store = await prisma.store.create({
      data: { name, location },
    });

    res.status(201).json({
      message: "Store added successfully",
      store,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all stores
router.get("/", async (req, res) => {
  try {
    const stores = await prisma.store.findMany({
      orderBy: { id: "asc" },
    });

    res.json(stores);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
