
const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");

// POST /api/inward
// Creates invoice, invoice items and INWARD stock movements.
router.post("/", async (req, res) => {
  try {
    const {
      invoiceNumber,
      invoiceDate,
      receiptDate,
      receivedDate,
      materialDate,
      gstNumber,
      companyName,
      supplierId,
      storeId,
      supplierID,
      storeID,
      handledBy,
      receiver,
      items,
    } = req.body;

    const finalSupplierId = Number(supplierId ?? supplierID);
    const finalStoreId = Number(storeId ?? storeID);

    if (
      !invoiceNumber ||
      !invoiceDate ||
      !Number.isInteger(finalSupplierId) ||
      finalSupplierId <= 0 ||
      !Number.isInteger(finalStoreId) ||
      finalStoreId <= 0 ||
      !String(handledBy || "").trim() ||
      !String(receiver || "").trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invoice number, invoice date, supplier, store, handled by, receiver and items are required",
      });
    }

    const parsedInvoiceDate = new Date(invoiceDate);
    const parsedReceiptDate = new Date(receivedDate || receiptDate || "");
    const parsedMaterialDate = materialDate
      ? new Date(materialDate)
      : null;

    if (
      Number.isNaN(parsedInvoiceDate.getTime()) ||
      Number.isNaN(parsedReceiptDate.getTime()) ||
      (parsedMaterialDate &&
        Number.isNaN(parsedMaterialDate.getTime()))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice date or received date",
      });
    }

    const preparedItems = [];

    for (const item of items) {
      const materialId = Number(item.materialId);
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);
      const unit = String(item.unit || "").trim();

      if (
        !Number.isInteger(materialId) ||
        materialId <= 0 ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        !Number.isFinite(unitPrice) ||
        unitPrice < 0 ||
        !unit
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid material item details",
          item,
        });
      }

      preparedItems.push({
        materialId,
        quantity,
        unitPrice,
        unit,
        description: item.description || null,
      });
    }

    const totalAmount = preparedItems.reduce(
      (total, item) => total + item.quantity * item.unitPrice,
      0
    );

    const result = await prisma.$transaction(
      async (tx) => {
        const supplier = await tx.supplier.findUnique({
          where: { id: finalSupplierId },
        });

        if (!supplier) {
          throw new Error("SUPPLIER_NOT_FOUND");
        }

        const store = await tx.store.findUnique({
          where: { id: finalStoreId },
        });

        if (!store) {
          throw new Error("STORE_NOT_FOUND");
        }

        for (const item of preparedItems) {
          const material = await tx.material.findUnique({
            where: { id: item.materialId },
          });

          if (!material) {
            throw new Error(`MATERIAL_NOT_FOUND:${item.materialId}`);
          }
        }

        const finalGstNumber =
          String(gstNumber || supplier.gstNumber || "").trim() || null;

        // Create purchase invoice using actual Prisma relation names
        const invoice = await tx.purchaseInvoice.create({
          data: {
            invoiceNumber: String(invoiceNumber).trim(),
            invoiceDate: parsedInvoiceDate,
            receiptDate: parsedReceiptDate,
            materialDate: parsedMaterialDate,
            gstNumber: finalGstNumber,
            companyName: companyName || null,
            totalAmount,
            supplierId: finalSupplierId,

            PurchaseInvoiceItem: {
              create: preparedItems.map((item) => ({
                description: item.description,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                unit: item.unit,
                materialId: item.materialId,
              })),
            },
          },
          include: {
            Supplier: true,
            PurchaseInvoiceItem: {
              include: {
                Material: true,
              },
            },
          },
        });

        // Create one INWARD movement for each invoice item
        const movements = await Promise.all(
          invoice.PurchaseInvoiceItem.map((item) =>
            tx.movement.create({
              data: {
                type: "INWARD",
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                date: invoice.receiptDate,
                reference: invoice.invoiceNumber,
                receiver: String(receiver).trim(),
                handledBy: String(handledBy).trim(),
                storeId: finalStoreId,
                materialId: item.materialId,
                supplierId: finalSupplierId,
              },
            })
          )
        );

        return {
          invoice,
          movements,
          store,
        };
      },
      {
        maxWait: 20000,
        timeout: 30000,
      }
    );

    return res.status(201).json({
      success: true,
      message: "Inward invoice saved and stock updated successfully",
      invoice: result.invoice,
      store: result.store,
      totalItems: result.invoice.PurchaseInvoiceItem.length,
      totalQuantity: result.invoice.PurchaseInvoiceItem.reduce(
        (total, item) => total + item.quantity,
        0
      ),
      totalAmount: result.invoice.totalAmount,
      movementsCreated: result.movements.length,
    });
  } catch (error) {
    console.error("INWARD API ERROR:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "This invoice number already exists for this supplier",
      });
    }

    if (error.message === "SUPPLIER_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    if (error.message === "STORE_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    if (String(error.message).startsWith("MATERIAL_NOT_FOUND:")) {
      return res.status(404).json({
        success: false,
        message: `Material not found: ${error.message.split(":")[1]}`,
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to save inward invoice",
    });
  }
});

module.exports = router;
