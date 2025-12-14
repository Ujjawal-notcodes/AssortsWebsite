const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  sku: {
    type: String,
    required: [true, "SKU is must required"],
    unique: true,
  },
  categoryname: {
    type: String,
    required: true,
  },
  subcategoryName: {
    type: String,
    required: true,
  },
  details: {
    type: String,
    required: true,
  },
  productname: {
    type: String,
    required: true,
  },
  image1: { type: String, required: true },
  image2: String,
  image3: String,
  image4: String,
  tableData: String,
  active: { type: Boolean, default: false },
  hotProduct: { type: Boolean, default: false },
});

const product = mongoose.model("product", productSchema);

module.exports = { product, productSchema };
