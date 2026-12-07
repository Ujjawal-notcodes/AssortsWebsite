const API_HOST = "https://api.assortsmachinetools.com";

/**
 * Resolves a product/category/banner image URL and applies Cloudinary
 * automatic format, quality, and responsive width transformations.
 */
export function getOptimizedImageUrl(image, { width = 400, crop = "limit" } = {}) {
  if (!image || typeof image !== "string") return "";
  const trimmed = image.trim();
  if (!trimmed) return "";

  if (trimmed.includes("res.cloudinary.com") && trimmed.includes("/upload/")) {
    const [prefix, rest] = trimmed.split("/upload/");
    if (!rest) return trimmed;

    const firstSegment = rest.split("/")[0] || "";
    if (/\bw_\d+/.test(firstSegment)) {
      return trimmed;
    }

    if (/^(f_auto|q_auto)/.test(firstSegment)) {
      const remaining = rest.slice(firstSegment.length);
      const sizedSegment = width
        ? `${firstSegment},w_${width},c_${crop}`
        : firstSegment;
      return `${prefix}/upload/${sizedSegment}${remaining}`;
    }

    const transform = width
      ? `f_auto,q_auto,w_${width},c_${crop}`
      : "f_auto,q_auto";
    return `${prefix}/upload/${transform}/${rest}`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `${API_HOST}/${trimmed.replace(/^\/+/, "")}`;
}
