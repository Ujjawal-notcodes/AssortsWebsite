import { getOptimizedImageUrl } from "./cloudinary";

test("injects f_auto,q_auto,w_400,c_limit into Cloudinary upload URLs", () => {
  const raw = "https://res.cloudinary.com/dddh1zydd/image/upload/v1766402850/1_copy_z4fkoj.jpg";
  expect(getOptimizedImageUrl(raw, { width: 400 })).toBe(
    "https://res.cloudinary.com/dddh1zydd/image/upload/f_auto,q_auto,w_400,c_limit/v1766402850/1_copy_z4fkoj.jpg"
  );
});

test("appends width and crop when f_auto,q_auto is already stored without width", () => {
  const stored = "https://res.cloudinary.com/dddh1zydd/image/upload/f_auto,q_auto/51q7ZWTya-L._SL1500__x3yvda";
  expect(getOptimizedImageUrl(stored, { width: 400 })).toBe(
    "https://res.cloudinary.com/dddh1zydd/image/upload/f_auto,q_auto,w_400,c_limit/51q7ZWTya-L._SL1500__x3yvda"
  );
});

test("does not double-transform already width-sized Cloudinary URLs", () => {
  const already = "https://res.cloudinary.com/dddh1zydd/image/upload/f_auto,q_auto,w_400,c_limit/v1/a.jpg";
  expect(getOptimizedImageUrl(already, { width: 400 })).toBe(already);
});

test("preserves non-Cloudinary and relative paths", () => {
  expect(getOptimizedImageUrl("Public/Image/pic.jpg")).toBe(
    "https://api.assortsmachinetools.com/Public/Image/pic.jpg"
  );
  expect(getOptimizedImageUrl("https://example.com/a.jpg")).toBe("https://example.com/a.jpg");
  expect(getOptimizedImageUrl("")).toBe("");
});
