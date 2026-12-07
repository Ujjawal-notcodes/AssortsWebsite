const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const productModelPath = path.resolve(__dirname, "../Model/ProductModel.js");
const cloudinaryPath = path.resolve(__dirname, "../Cloudnary/Cloudnary.js");
const controllerPath = path.resolve(__dirname, "../Controllar/ProductControllar.js");
const cachePath = path.resolve(__dirname, "../utils/productCache.js");

const SAMPLE_DOCS = Array.from({ length: 65 }, (_, i) => ({
  _id: `prod-${i + 1}`,
  sku: `SKU-${i + 1}`,
  productname: `Precision Tool ${i + 1}`,
  categoryname: i % 2 === 0 ? "Milling Machine Accessories " : "Lathe Machine Accessories",
  subcategoryName: i % 3 === 0 ? "Fly Cutters" : "Collets",
  image1: "https://res.cloudinary.com/demo/image/upload/v1/sample.jpg",
  image2: "https://res.cloudinary.com/demo/image/upload/v1/sample2.jpg",
  details: `Full details for tool ${i + 1}`,
  tableData: `<table><tr><td>Huge specs ${i + 1}</td></tr></table>`,
  active: i < 40,
  hotProduct: i % 2 === 0,
}));

function matchRegexOrEqual(docVal, cond) {
  if (cond instanceof RegExp) return cond.test(String(docVal || ""));
  return docVal === cond;
}

function matchesFilter(doc, filter = {}) {
  for (const [key, val] of Object.entries(filter)) {
    if (key === "$or") {
      const ok = val.some((clause) => matchesFilter(doc, clause));
      if (!ok) return false;
    } else if (!matchRegexOrEqual(doc[key], val)) {
      return false;
    }
  }
  return true;
}

function projectDoc(doc, projectionStr) {
  if (!projectionStr) return { ...doc };
  const fields = projectionStr.split(/\s+/).filter(Boolean);
  const out = {};
  for (const f of fields) {
    if (f in doc) out[f] = doc[f];
  }
  return out;
}

function setupMockedController() {
  let dbCalls = 0;
  let lastQuerySpec = null;
  let docs = SAMPLE_DOCS.map((d) => ({ ...d }));

  function MockProduct(payload) {
    Object.assign(this, payload);
    this._id = `prod-new-${docs.length + 1}`;
    this.save = async () => {
      docs.unshift({ ...this });
      return this;
    };
  }

  MockProduct.find = (filter = {}) => {
    const state = { filter, projection: null, skipN: 0, limitN: docs.length };
    const chain = {
      select(proj) {
        state.projection = proj;
        return chain;
      },
      sort() {
        return chain;
      },
      skip(n) {
        state.skipN = n;
        return chain;
      },
      limit(n) {
        state.limitN = n;
        return chain;
      },
      async lean() {
        dbCalls += 1;
        lastQuerySpec = { ...state };
        const filtered = docs.filter((d) => matchesFilter(d, state.filter));
        return filtered
          .slice(state.skipN, state.skipN + state.limitN)
          .map((d) => projectDoc(d, state.projection));
      },
    };
    return chain;
  };

  MockProduct.countDocuments = async (filter = {}) => {
    return docs.filter((d) => matchesFilter(d, filter)).length;
  };

  MockProduct.findOne = (filter = {}) => {
    const found = docs.find((d) => matchesFilter(d, filter)) || null;
    if (!found) {
      return {
        lean: async () => null,
      };
    }
    const record = {
      ...found,
      save: async () => {
        const idx = docs.findIndex((d) => d._id === found._id);
        if (idx >= 0) docs[idx] = { ...record };
        return record;
      },
      deleteOne: async () => {
        docs = docs.filter((d) => d._id !== found._id);
      },
    };
    return Object.assign(Promise.resolve(record), {
      lean: async () => ({ ...found }),
    });
  };

  require.cache[productModelPath] = {
    id: productModelPath,
    filename: productModelPath,
    loaded: true,
    exports: { product: MockProduct },
  };
  require.cache[cloudinaryPath] = {
    id: cloudinaryPath,
    filename: cloudinaryPath,
    loaded: true,
    exports: {
      uploadImage: async () => "https://res.cloudinary.com/demo/image/upload/v1/new.jpg",
      deleteImage: async () => {},
    },
  };
  delete require.cache[controllerPath];
  const cache = require(cachePath);
  cache.invalidateCatalogCache();
  const controller = require(controllerPath);

  return {
    controller,
    cache,
    getDbCalls: () => dbCalls,
    getLastQuerySpec: () => lastQuerySpec,
  };
}

function makeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    set(k, v) {
      this.headers[k] = v;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("getproduct defaults to page=1, limit=20, slim projection, and excludes tableData/details", async () => {
  const { controller } = setupMockedController();
  const res = makeRes();

  await controller.getproduct({ query: {} }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data.length, 20);
  assert.deepEqual(res.body.pagination, {
    page: 1,
    limit: 20,
    total: 65,
    totalPages: 4,
    hasNextPage: true,
    hasPrevPage: false,
  });
  assert.equal(res.headers["Cache-Control"], "public, max-age=60, stale-while-revalidate=120");
  assert.equal("tableData" in res.body.data[0], false);
  assert.equal("details" in res.body.data[0], false);
  assert.equal("image2" in res.body.data[0], false);
});

test("getproduct blocks unrestricted ?all=true and clamps excessive limit to 50", async () => {
  const { controller } = setupMockedController();
  const res = makeRes();

  await controller.getproduct({ query: { all: "true", limit: "999", fields: "full" } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data.length, 50);
  assert.equal(res.body.pagination.limit, 50);
  assert.equal("tableData" in res.body.data[0], false);
});

test("getproduct supports trimmed category, subcategory, and search filters", async () => {
  const { controller } = setupMockedController();

  const catRes = makeRes();
  await controller.getproduct({ query: { category: "Milling Machine Accessories" } }, catRes);
  assert.equal(catRes.body.pagination.total, 33);

  const subRes = makeRes();
  await controller.getproduct({ query: { subcategory: "Fly Cutters" } }, subRes);
  assert.equal(subRes.body.pagination.total, 22);

  const searchRes = makeRes();
  await controller.getproduct({ query: { search: "SKU-10" } }, searchRes);
  assert.equal(searchRes.body.pagination.total, 1);
  assert.equal(searchRes.body.data[0].sku, "SKU-10");
});

test("newLanchProduct and hotProduct enforce active/hot filters and bounded pagination", async () => {
  const { controller } = setupMockedController();

  const newRes = makeRes();
  await controller.newLanchProduct({ query: {} }, newRes);
  assert.equal(newRes.body.pagination.total, 40);
  assert.equal(newRes.body.data.length, 20);
  assert.ok(newRes.body.data.every((p) => p.active === true));

  const hotRes = makeRes();
  await controller.hotProduct({ query: {} }, hotRes);
  assert.equal(hotRes.body.pagination.total, 33);
  assert.equal(hotRes.body.data.length, 12);
  assert.ok(hotRes.body.data.every((p) => p.hotProduct === true));
});

test("getSinglrproduct returns full product document including tableData and details", async () => {
  const { controller } = setupMockedController();
  const res = makeRes();

  await controller.getSinglrproduct({ params: { _id: "prod-1" } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data._id, "prod-1");
  assert.ok(res.body.data.tableData.includes("Huge specs 1"));
  assert.ok(res.body.data.details.includes("Full details"));
  assert.ok(res.body.data.image2);
});

test("cache serves repeat reads without hitting DB and invalidates on product mutations", async () => {
  const { controller, getDbCalls } = setupMockedController();

  await controller.getproduct({ query: { page: "1", limit: "10" } }, makeRes());
  assert.equal(getDbCalls(), 1);

  await controller.getproduct({ query: { page: "1", limit: "10" } }, makeRes());
  assert.equal(getDbCalls(), 1);

  const updateRes = makeRes();
  await controller.updateProduct({ params: { _id: "prod-1" }, body: { productname: "Updated Tool" } }, updateRes);
  assert.equal(updateRes.statusCode, 200);

  await controller.getproduct({ query: { page: "1", limit: "10" } }, makeRes());
  assert.equal(getDbCalls(), 2);

  const delRes = makeRes();
  await controller.deleteRecord({ params: { _id: "prod-2" } }, delRes);
  assert.equal(delRes.statusCode, 200);

  await controller.getproduct({ query: { page: "1", limit: "10" } }, makeRes());
  assert.equal(getDbCalls(), 3);
});
