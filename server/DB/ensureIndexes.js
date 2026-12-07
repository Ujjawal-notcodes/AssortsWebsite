const { product } = require("../Model/ProductModel");
const subcategory = require("../Model/SubcategoryModel");

/**
 * Ensures only query-justified non-unique indexes exist.
 * Does NOT create a unique SKU index because duplicate SKUs exist in live data.
 */
async function ensureIndexes() {
  const indexSpecs = [
    { collection: product.collection, keys: { active: 1, _id: -1 }, name: "idx_product_active_id" },
    { collection: product.collection, keys: { hotProduct: 1, _id: -1 }, name: "idx_product_hot_id" },
    { collection: product.collection, keys: { categoryname: 1, _id: -1 }, name: "idx_product_category_id" },
    { collection: product.collection, keys: { subcategoryName: 1, _id: -1 }, name: "idx_product_subcategory_id" },
    { collection: subcategory.collection, keys: { categoryname: 1 }, name: "idx_subcategory_categoryname" },
  ];

  for (const spec of indexSpecs) {
    try {
      await spec.collection.createIndex(spec.keys, { name: spec.name, background: true });
    } catch (error) {
      console.warn(`Index warning (${spec.name}):`, error.message);
    }
  }
}

module.exports = ensureIndexes;
