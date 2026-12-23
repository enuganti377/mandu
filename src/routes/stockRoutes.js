
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

// GET /api/stock
router.get("/", async (req, res) => {
  try {
    const movements = await prisma.movement.findMany({
      include: {
        Store: true,
        Material: true,
      },
      orderBy: {
        date: "desc",
      },
    });

    const stockMap = {};

    for (const movement of movements) {
      const key = `${movement.storeId}-${movement.materialId}`;

      if (!stockMap[key]) {
        stockMap[key] = {
          storeId: movement.storeId,
          storeName: movement.Store.name,
          materialId: movement.materialId,
          materialName: movement.Material.name,
          unit: movement.Material.unit,
          currentStock: 0,
        };
      }

      if (
        movement.type === "OPENING" ||
        movement.type === "INWARD"
      ) {
        stockMap[key].currentStock += movement.quantity;
      } else if (movement.type === "OUTWARD") {
        stockMap[key].currentStock -= movement.quantity;
      }
    }

    res.status(200).json({
      success: true,
      stock: Object.values(stockMap),
    });
  } catch (error) {
    console.error("STOCK API ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
