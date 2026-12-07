const express = require("express");
const router = express.Router();
const multer = require("multer");
const csv = require("csv-parser");
const fs = require("fs");
const path = require("path");
const { product: Product } = require("../Model/ProductModel");
const { invalidateCatalogCache } = require("../utils/productCache");

const upload = multer({ dest: "uploads/" });

router.post("/import-csv", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "CSV file missing" });
  }

  const filePath = req.file.path;
  const rows = [];

  try {
    await new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv({ mapHeaders: ({ header }) => header.trim() }))
        .on("data", (row) => rows.push(row))
        .on("end", resolve)
        .on("error", reject);
    });

    console.log("CSV ROWS READ:", rows);

    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const row of rows) {
      const sku = row["sku"] || row["SKU"] || row["Sku"];

      if (!sku) {
        skipped++;
        continue;
      }

      const productData = {
        sku: sku.trim(),
        categoryname: row["categoryname"] || "",
        subcategoryName: row["subcategoryName"] || row["subcategoryname"] || "",
        details: row["details"] || "",
        productname: row["productname"] || "",
        image1: row["image1"] || "",
        image2: row["image2"] || "",
        image3: row["image3"] || "",
        image4: row["image4"] || "",
        tableData: row["tableData"] || row["tabledata"] || "",
        active: row["active"] === "TRUE",
        hotProduct: row["hotProduct"] === "TRUE",
      };

      const existing = await Product.findOneAndUpdate(
        { sku },
        productData,
        { upsert: true, new: false }
      );

      if (existing) updated++;
      else created++;
    }

    fs.unlinkSync(filePath);
    invalidateCatalogCache();

    res.json({
      message: "CSV import completed",
      created,
      updated,
      skipped,
      total: rows.length
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "CSV import failed", error: err.message });
  }
});

module.exports = router;
