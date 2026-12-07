const fs = require("fs");
const path = require("path");
const { uploadImage, deleteImage } = require("../Cloudnary/Cloudnary");
const { product } = require("../Model/ProductModel");
const {
  getCached,
  setCached,
  invalidateCatalogCache,
} = require("../utils/productCache");

const LISTING_PROJECTION =
  "_id sku productname categoryname subcategoryName image1 active hotProduct";
const DEFAULT_LIMIT = 20;
const HOT_DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;
const LISTING_CACHE_TTL_MS = 60_000;
const DETAIL_CACHE_TTL_MS = 120_000;

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parsePagination(query = {}, defaultLimit = DEFAULT_LIMIT) {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, MAX_LIMIT)
      : defaultLimit;
  return { page, limit, skip: (page - 1) * limit };
}

function parseOptionalBoolean(value) {
  if (value === true || value === "true" || value === "1") return true;
  if (value === false || value === "false" || value === "0") return false;
  return undefined;
}

function buildProductFilter(query = {}, forcedFilter = {}) {
  const filter = {};

  if (query.category && String(query.category).trim()) {
    const trimmed = String(query.category).trim();
    filter.categoryname = new RegExp(`^\\s*${escapeRegex(trimmed)}\\s*$`, "i");
  }

  if (query.subcategory && String(query.subcategory).trim()) {
    const trimmed = String(query.subcategory).trim();
    filter.subcategoryName = new RegExp(`^\\s*${escapeRegex(trimmed)}\\s*$`, "i");
  }

  if (query.search && String(query.search).trim()) {
    const searchRegex = new RegExp(escapeRegex(String(query.search).trim()), "i");
    filter.$or = [
      { productname: searchRegex },
      { sku: searchRegex },
      { categoryname: searchRegex },
      { subcategoryName: searchRegex },
    ];
  }

  const activeFlag = parseOptionalBoolean(query.active);
  if (activeFlag !== undefined) filter.active = activeFlag;

  const hotFlag = parseOptionalBoolean(query.hotProduct);
  if (hotFlag !== undefined) filter.hotProduct = hotFlag;

  return { ...filter, ...forcedFilter };
}

function buildCacheKey(prefix, query = {}, page, limit) {
  const normalized = {
    category: query.category ? String(query.category).trim().toLowerCase() : "",
    subcategory: query.subcategory ? String(query.subcategory).trim().toLowerCase() : "",
    search: query.search ? String(query.search).trim().toLowerCase() : "",
    active: query.active ?? "",
    hotProduct: query.hotProduct ?? "",
    page,
    limit,
  };
  return `${prefix}:${JSON.stringify(normalized)}`;
}

async function handlePaginatedListing(req, res, { cachePrefix, forcedFilter = {}, defaultLimit = DEFAULT_LIMIT }) {
  try {
    const { page, limit, skip } = parsePagination(req.query, defaultLimit);
    const cacheKey = buildCacheKey(cachePrefix, req.query, page, limit);

    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=120");

    const cached = getCached(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const filter = buildProductFilter(req.query, forcedFilter);

    const [data, total] = await Promise.all([
      product
        .find(filter)
        .select(LISTING_PROJECTION)
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      product.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const payload = {
      success: true,
      mess: "Record found",
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };

    setCached(cacheKey, payload, LISTING_CACHE_TTL_MS);
    return res.status(200).json(payload);
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      mess: "Internal Server Error",
    });
  }
}

const createRecord = async (req, res) => {
  try {
    const {
      sku,
      tableData,
      categoryname,
      subcategoryName,
      details,
      productname,
      active,
      hotProduct,
    } = req.body;

    if (!sku || !categoryname || !subcategoryName || !details || !productname) {
      return res.status(403).json({
        success: false,
        mess: "Fill all required fields (SKU, category, subcategory, details, product name)",
      });
    }

    const data = new product({
      sku,
      categoryname,
      subcategoryName,
      details,
      productname,
      tableData,
    });

    if (req.files) {
      if (req.files.image1) {
        const imagePath = req.files.image1[0].path;
        const url = await uploadImage(imagePath, "product-images");
        data.image1 = url;
      }
      if (req.files.image2) {
        const imagePath = req.files.image2[0].path;
        const url = await uploadImage(imagePath, "product-images");
        data.image2 = url;
      }
      if (req.files.image3) {
        const imagePath = req.files.image3[0].path;
        const url = await uploadImage(imagePath, "product-images");
        data.image3 = url;
      }
      if (req.files.image4) {
        const imagePath = req.files.image4[0].path;
        const url = await uploadImage(imagePath, "product-images");
        data.image4 = url;
      }
    }

    data.active = active ? active : false;
    data.hotProduct = hotProduct ? hotProduct : false;

    await data.save();
    invalidateCatalogCache();

    res.status(200).json({
      success: true,
      mess: "New Product created",
      data: data,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      mess: "Internal Server Error",
    });
  }
};

const deleteImageFile = (filePath) => {
  const fullPath = path.join(__dirname, "..", filePath);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
};

const deleteRecord = async (req, res) => {
  try {
    let data = await product.findOne({ _id: req.params._id });
    if (data) {
      deleteImage(data.image1);
      deleteImage(data.image2);
      deleteImage(data.image3);
      deleteImage(data.image4);

      await data.deleteOne();
      invalidateCatalogCache();
      res.status(200).json({
        success: true,
        mess: "Record deleted",
      });
    } else {
      res.status(404).json({
        success: false,
        mess: "Record Not Found",
      });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      mess: "Internal Server Error",
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    let data = await product.findOne({ _id: req.params._id });

    if (data) {
      data.sku = req.body.sku ?? data.sku;
      data.categoryname = req.body.categoryname ?? data.categoryname;
      data.productname = req.body.productname ?? data.productname;
      data.details = req.body.details ?? data.details;
      data.subcategoryName = req.body.subcategoryName ?? data.subcategoryName;
      data.tableData = req.body.tableData ?? data.tableData;

      if (req.files) {
        if (req.files.image1) {
          deleteImage(data.image1);
          const imagePath = req.files.image1[0].path;
          const url = await uploadImage(imagePath, "product-images");
          data.image1 = url;
        }
        if (req.files.image2) {
          deleteImage(data.image2);
          const imagePath = req.files.image2[0].path;
          const url = await uploadImage(imagePath, "product-images");
          data.image2 = url;
        }
        if (req.files.image3) {
          deleteImage(data.image3);
          const imagePath = req.files.image3[0].path;
          const url = await uploadImage(imagePath, "product-images");
          data.image3 = url;
        }
        if (req.files.image4) {
          deleteImage(data.image4);
          const imagePath = req.files.image4[0].path;
          const url = await uploadImage(imagePath, "product-images");
          data.image4 = url;
        }
      }

      data.active = req.body.active ?? data.active;
      data.hotProduct = req.body.hotProduct ?? data.hotProduct;

      await data.save();
      invalidateCatalogCache();

      res.status(200).json({
        success: true,
        mess: "Record updated successfully",
        data: data,
      });
    } else {
      return res.status(403).json({
        success: false,
        mess: "Record Not found",
      });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      mess: "Internal Server Error",
    });
  }
};

const getproduct = async (req, res) => {
  return handlePaginatedListing(req, res, {
    cachePrefix: "products:list",
    defaultLimit: DEFAULT_LIMIT,
  });
};

const getSinglrproduct = async (req, res) => {
  try {
    const id = req.params._id;
    const cacheKey = `products:detail:${id}`;

    res.set("Cache-Control", "public, max-age=120, stale-while-revalidate=300");

    const cached = getCached(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const data = await product.findOne({ _id: id }).lean();
    if (!data) {
      return res.status(404).json({
        success: false,
        mess: "Record not found",
      });
    }

    const payload = {
      success: true,
      mess: "Record found",
      data,
    };
    setCached(cacheKey, payload, DETAIL_CACHE_TTL_MS);
    return res.status(200).json(payload);
  } catch (error) {
    if (error && error.name === "CastError") {
      return res.status(404).json({
        success: false,
        mess: "Record not found",
      });
    }
    return res.status(500).json({
      success: false,
      mess: "Internal Server Error",
    });
  }
};

const newLanchProduct = async (req, res) => {
  return handlePaginatedListing(req, res, {
    cachePrefix: "products:new-launch",
    forcedFilter: { active: true },
    defaultLimit: DEFAULT_LIMIT,
  });
};

const hotProduct = async (req, res) => {
  return handlePaginatedListing(req, res, {
    cachePrefix: "products:hot",
    forcedFilter: { hotProduct: true },
    defaultLimit: HOT_DEFAULT_LIMIT,
  });
};

module.exports = {
  createRecord,
  deleteRecord,
  updateProduct,
  getproduct,
  getSinglrproduct,
  newLanchProduct,
  hotProduct,
};
