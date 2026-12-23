
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

// GET /api/invoices
router.get("/", async (req, res) => {
  try {
    const invoices = await prisma.purchaseInvoice.findMany({
      include: {
        Supplier: true,
        PurchaseInvoiceItem: {
          include: {
            Material: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json({
      success: true,
      totalInvoices: invoices.length,
      invoices,
    });
  } catch (error) {
    console.error("GET INVOICES ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET /api/invoices/supplier/:supplierId
router.get("/supplier/:supplierId", async (req, res) => {
  try {
    const supplierId = Number(req.params.supplierId);

    if (!Number.isInteger(supplierId) || supplierId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID",
      });
    }

    const invoices = await prisma.purchaseInvoice.findMany({
      where: { supplierId },
      include: {
        Supplier: true,
        PurchaseInvoiceItem: {
          include: {
            Material: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json({
      success: true,
      totalInvoices: invoices.length,
      invoices,
    });
  } catch (error) {
    console.error("SUPPLIER INVOICES ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// GET /api/invoices/:id
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice ID",
      });
    }

    const invoice = await prisma.purchaseInvoice.findUnique({
      where: { id },
      include: {
        Supplier: true,
        PurchaseInvoiceItem: {
          include: {
            Material: true,
          },
        },
      },
    });

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    res.json({
      success: true,
      invoice,
    });
  } catch (error) {
    console.error("GET INVOICE ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
