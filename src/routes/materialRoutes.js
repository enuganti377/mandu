
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

// Add a material
router.post("/", async (req, res) => {
  try {
    const { code, name, category, unit } = req.body;

    if (!code || !name || !unit) {
      return res.status(400).json({
        message: "Code, name and unit are required",
      });
    }

    const material = await prisma.material.create({
      data: {
        code,
        name,
        category,
        unit,
      },
    });

    res.status(201).json({
      message: "Material added successfully",
      material,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all materials
router.get("/", async (req, res) => {
  try {
    const materials = await prisma.material.findMany({
      orderBy: { id: "desc" },
    });

    res.json(materials);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
