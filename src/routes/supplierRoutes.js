
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

// Add supplier
router.post("/", async (req, res) => {
  try {
    const { name, phone, address, gstNumber } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({
        message: "Supplier name is required",
      });
    }

    const supplier = await prisma.supplier.create({
      data: {
        name: String(name).trim(),
        phone: phone || null,
        address: address || null,
        gstNumber: gstNumber
          ? String(gstNumber).trim().toUpperCase()
          : null,
      },
    });

    return res.status(201).json({
      message: "Supplier added successfully",
      supplier,
    });
  } catch (error) {
    console.error("ADD SUPPLIER ERROR:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This GST number is already registered",
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
});

// Get all suppliers
router.get("/", async (req, res) => {
  try {
    const suppliers = await prisma.supplier.findMany({
      orderBy: { id: "desc" },
    });

    return res.json(suppliers);
  } catch (error) {
    console.error("GET SUPPLIERS ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
});

// Update existing supplier
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, phone, address, gstNumber } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid supplier ID",
      });
    }

    const supplier = await prisma.supplier.update({
      where: { id },
      data: {
        ...(name !== undefined && {
          name: String(name).trim(),
        }),
        ...(phone !== undefined && {
          phone: phone || null,
        }),
        ...(address !== undefined && {
          address: address || null,
        }),
        ...(gstNumber !== undefined && {
          gstNumber: gstNumber
            ? String(gstNumber).trim().toUpperCase()
            : null,
        }),
      },
    });

    return res.json({
      message: "Supplier updated successfully",
      supplier,
    });
  } catch (error) {
    console.error("UPDATE SUPPLIER ERROR:", error);

    if (error.code === "P2025") {
      return res.status(404).json({
        message: "Supplier not found",
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This GST number is already registered",
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
});

module.exports = router;
