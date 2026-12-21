const usdFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function nonNegative(value) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim()))
    return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function count(value) {
  const number = nonNegative(value);
  return Number.isSafeInteger(number) ? number : null;
}

export function formatProductPrice(price) {
  return Number.isFinite(price) ? usdFormat.format(price) : "Price unavailable";
}

export function stockLabel(stock) {
  if (stock == null) return "Stock unavailable";
  if (stock === 0) return "Out of stock";
  return (stock <= 5 ? "Low stock (" : "In stock (") + stock + ")";
}

export function canBuy(product, quantity = 1) {
  return (
    Number.isFinite(product?.price) &&
    product.price >= 0 &&
    Number.isSafeInteger(quantity) &&
    quantity > 0 &&
    Number.isSafeInteger(product.stock) &&
    quantity <= 9999 && quantity <= product.stock
  );
}

export function addCartUnits(current, product, quantity) {
  if (!product || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99)
    return current;
  const count = current.filter(id => id === product.id).length;
  return canBuy(product, count + quantity)
    ? [...current, ...Array(quantity).fill(product.id)]
    : current;
}

export function cartSummary(products, cart) {
  const quantities = new Map();
  for (const id of cart) quantities.set(id, (quantities.get(id) ?? 0) + 1);
  const byId = new Map(products.map((product) => [product.id, product]));
  const items = Array.from(quantities, ([id, quantity]) => {
    const product = byId.get(id) ?? {
      id,
      name: "Product unavailable (#" + id + ")",
    };
    const cents = canBuy(product, quantity)
      ? Math.round(product.price * 100) * quantity
      : null;
    return { ...product, quantity, cents };
  });
  const blocked = items.some((item) => item.cents === null);
  const subtotal = blocked
    ? null
    : items.reduce((sum, item) => sum + item.cents, 0);
  return { items, blocked, subtotal };
}

export function resolveProductImage(image) {
  if (!image) return "";

  if (image.startsWith("/uploads/products/") && import.meta.env.DEV) {
    return `http://${window.location.hostname}:5000${image}`;
  }

  return image;
}

export function normalizeProduct(product) {
  const price = nonNegative(product.price);
  const oldPrice = nonNegative(product.old_price ?? product.oldPrice);
  // Match admin create and update, including rows with missing or stale discount data.
  const discount = price > 0 && oldPrice > price
    ? Math.round((1 - price / oldPrice) * 100)
    : 0;

  let features = product.features;

  if (typeof features === "string") {
    try {
      features = JSON.parse(features);
    } catch {
      features = [];
    }
  }

  return {
    ...product,
    imagePath: product.image,
    image: resolveProductImage(product.image),
    id: Number(product.id),
    price,
    oldPrice,
    discount,
    stock: count(product.stock),
    reviewCount: count(product.reviewCount ?? product.reviews),
    features: Array.isArray(features) ? features : [],
    bestSeller: Boolean(Number(product.bestSeller)),
    topBrand: Boolean(Number(product.topBrand)),
  };
}
