import axios from "axios";

const API_BASE = "https://api.assortsmachinetools.com/api";
const TTL_MS = 120_000;

const memory = {
  categories: { data: null, expiresAt: 0, promise: null },
  subcategories: { data: null, expiresAt: 0, promise: null },
};

async function fetchShared(key, endpoint) {
  const entry = memory[key];
  if (entry.data && Date.now() < entry.expiresAt) {
    return entry.data;
  }
  if (entry.promise) {
    return entry.promise;
  }

  entry.promise = axios
    .get(`${API_BASE}/${endpoint}`)
    .then((res) => {
      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      entry.data = rows;
      entry.expiresAt = Date.now() + TTL_MS;
      return rows;
    })
    .finally(() => {
      entry.promise = null;
    });

  return entry.promise;
}

export function getCategories() {
  return fetchShared("categories", "category");
}

export function getSubcategories() {
  return fetchShared("subcategories", "subcategory");
}
