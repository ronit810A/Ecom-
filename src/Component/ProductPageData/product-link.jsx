import { Link } from "react-router-dom";

function ProductLink({ id, className = "", children, ...props }) {
  return (
    <Link {...props} className={`product-name-link ${className}`} to={`/shop/product/${id}`}>
      {children}
    </Link>
  );
}

export default ProductLink;
