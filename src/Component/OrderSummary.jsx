import ProductLink from "./ProductPageData/product-link";

export default function OrderSummary({ data }) {
  return (
    <>
      <ul>
        {data.lines.map((line) => (
          <li key={line.id}>
            <ProductLink id={line.id}>
              {line.name} &times; {line.quantity}
            </ProductLink>
            <strong>${line.line_total}</strong>
          </li>
        ))}
      </ul>
      <p>
        Subtotal ${data.subtotal}{" "}
        {data.couponCode && (
          <span className="text-break">
            &middot; Coupon {data.couponCode} -${data.discount}
          </span>
        )}{" "}
        &middot; Shipping ${data.shipping}
      </p>
      <strong>Total ${data.total}</strong>
    </>
  );
}
