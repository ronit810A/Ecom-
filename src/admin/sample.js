export const money = (value) => {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "N/A";
  }

  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
};
export const products = [
  ["Beoplay H95 Headphones", "Audio", "Bang & Olufsen", 899, 46, "imgsp4"],
  ["MacBook Pro 14″", "Computers", "Apple", 1999, 18, "imgsp5"],
  ["Apple Watch Series 9", "Wearables", "Apple", 399, 4, "imgsp6"],
  ["PlayStation 5", "Gaming", "Sony", 499, 23, "imgsp1"],
  ["AirPods Pro 2", "Audio", "Apple", 249, 2, "airpod"],
  ["iPhone 12 Pro", "Phones", "Apple", 699, 0, "iphone-12"],
  ["Xbox Series X", "Gaming", "Microsoft", 499, 12, "xbox"],
  ["EOS Mirrorless Camera", "Cameras", "Canon", 799, 3, "camera"],
  ["Wireless Controller", "Gaming", "Microsoft", 59, 0, "controller"],
  ["iMac 24″", "Computers", "Apple", 1299, 7, "imgsp3"],
  ["Home Security Camera", "Cameras", "Arlo", 129, 24, "imgsp7"],
  ["Mini Pro Drone", "Cameras", "DJI", 749, 6, "drone"],
].map(([name, category, brand, price, stock, image], index) => ({
  id: index + 1,
  name,
  category,
  brand,
  price,
  stock,
  image: "/images/" + image + ".png",
  status: index === 9 ? "Draft" : "Active",
}));
export const orders = [
  ["Olivia Bennett", 249, "Delivered", 3],
  ["James Wilson", 899, "Processing", 2],
  ["Sophia Davis", 499, "Shipped", 5],
  ["Ethan Brooks", 1299, "Delivered", 1],
  ["Mia Taylor", 399, "Cancelled", 7],
  ["Daniel Carter", 699, "Processing", 4],
  ["Amelia Clark", 1999, "Shipped", 6],
  ["Lucas Green", 799, "Delivered", 8],
].map(([name, total, status, avatar], i) => ({
  id: "#EC-" + (10482 - i),
  name,
  total,
  status,
  avatar,
  date: "Dec " + (15 - Math.floor(i / 3)) + ", 2026",
}));
export const activity = [
  ["New order #EC-10482", "2 min ago"],
  ["MacBook Pro inventory updated", "18 min ago"],
  ["New customer registered", "35 min ago"],
  ["Winter sale coupon created", "1 hour ago"],
];
export const profile = { name: "Alex Chen", avatar: 1 };
export const categories = [...new Set(products.map((p) => p.category))];
export const brands = [...new Set(products.map((p) => p.brand))];
