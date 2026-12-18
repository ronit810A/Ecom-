export default function DiscountBadge({ product, className = "seller-product-discount" }) {
  if (!(product.discount > 0)) return null;

  return <span className={className}>-{product.discount}%</span>;
}
