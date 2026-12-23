
const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const cors = require("cors");

const materialRoutes = require("./src/routes/materialRoutes");
const supplierRoutes = require("./src/routes/supplierRoutes");
const storeRoutes = require("./src/routes/storeRoutes");
const movementRoutes = require("./src/routes/movementRoutes");
const projectRoutes = require("./src/routes/projectRoutes");
const inwardRoutes = require("./src/routes/inwardRoutes");
const stockRoutes = require("./src/routes/stockRoutes");
const invoiceRoutes = require("./src/routes/invoiceRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/materials", materialRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api/movements", movementRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/inward", inwardRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/stock", stockRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "MEPL Inventory API is running"
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
