/*
  Warnings:

  - A unique constraint covering the columns `[supplierId,invoiceNumber]` on the table `PurchaseInvoice` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "PurchaseInvoice_invoiceNumber_idx";

-- DropIndex
DROP INDEX "PurchaseInvoice_supplierId_idx";

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseInvoice_supplierId_invoiceNumber_key" ON "PurchaseInvoice"("supplierId", "invoiceNumber");
