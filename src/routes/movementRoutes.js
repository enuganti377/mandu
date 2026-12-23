
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

// POST /api/movements
router.post("/", async (req, res) => {
  try {
    const {
      type,
      quantity,
      unitPrice,
      date,
      issueDate,
      storeId,
      materialId,
      projectId,
      receiver,
      handledBy,
      reference,
      remarks,
    } = req.body;

    if (!["OPENING", "OUTWARD"].includes(type)) {
      return res.status(400).json({
        success: false,
        message:
          "Use /api/inward for supplier inward entries. Movement type must be OPENING or OUTWARD.",
      });
    }

    const qty = Number(quantity);
    const store = Number(storeId);
    const material = Number(materialId);
    const project = projectId ? Number(projectId) : null;
    const price =
      unitPrice !== undefined && unitPrice !== null
        ? Number(unitPrice)
        : null;

    // Accept issueDate or date from frontend
    const movementDateValue = issueDate || date;
    const movementDate = movementDateValue
      ? new Date(movementDateValue)
      : new Date();

    if (Number.isNaN(movementDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid issue date",
      });
    }

    if (
      !Number.isFinite(qty) || qty <= 0 ||
      !Number.isInteger(store) || store <= 0 ||
      !Number.isInteger(material) || material <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid quantity, storeId and materialId are required",
      });
    }

    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      return res.status(400).json({
        success: false,
        message: "Unit price must be zero or greater",
      });
    }

    if (type === "OUTWARD") {
      if (!Number.isInteger(project) || project <= 0) {
        return res.status(400).json({
          success: false,
          message: "Valid projectId is required for outward stock",
        });
      }

      if (
        !String(receiver || "").trim() ||
        !String(handledBy || "").trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Receiver and handledBy are required for outward stock",
        });
      }
    }

    const storeExists = await prisma.store.findUnique({
      where: { id: store },
    });

    const materialExists = await prisma.material.findUnique({
      where: { id: material },
    });

    if (!storeExists || !materialExists) {
      return res.status(404).json({
        success: false,
        message: "Store or material not found",
      });
    }

    if (type === "OUTWARD") {
      const projectExists = await prisma.project.findUnique({
        where: { id: project },
      });

      if (!projectExists) {
        return res.status(404).json({
          success: false,
          message: "Project not found",
        });
      }
    }

    const movement = await prisma.$transaction(async (tx) => {
      if (type === "OUTWARD") {
        const movements = await tx.movement.findMany({
          where: {
            storeId: store,
            materialId: material,
          },
        });

        const availableStock = movements.reduce((total, item) => {
          if (["OPENING", "INWARD"].includes(item.type)) {
            return total + item.quantity;
          }

          if (item.type === "OUTWARD") {
            return total - item.quantity;
          }

          return total;
        }, 0);

        if (qty > availableStock) {
          const error = new Error("INSUFFICIENT_STOCK");
          error.availableStock = availableStock;
          throw error;
        }
      }

      return tx.movement.create({
        data: {
          type,
          quantity: qty,
          unitPrice: price,
          date: movementDate,
          storeId: store,
          materialId: material,
          projectId: project,
          receiver: receiver || null,
          handledBy: handledBy || null,
          reference: reference || null,
          remarks: remarks || null,
        },
        include: {
          Store: true,
          Material: true,
          Project: true,
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: "Stock movement recorded successfully",
      movement,
    });
  } catch (error) {
    console.error("MOVEMENT API ERROR:", error);

    if (error.message === "INSUFFICIENT_STOCK") {
      return res.status(400).json({
        success: false,
        message: "Insufficient stock",
        availableStock: error.availableStock,
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET /api/movements
router.get("/", async (req, res) => {
  try {
    const movements = await prisma.movement.findMany({
      include: {
        Store: true,
        Material: true,
        Supplier: true,
        Project: true,
      },
      orderBy: {
        date: "desc",
      },
    });

    res.json({
      success: true,
      totalMovements: movements.length,
      movements,
    });
  } catch (error) {
    console.error("GET MOVEMENTS ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
