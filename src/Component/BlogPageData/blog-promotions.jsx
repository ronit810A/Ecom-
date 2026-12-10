import { Link } from "react-router-dom";
import phoneBanner from "../../assets/banner-ads.png";
import noteBanner from "../../assets/banner-ads2.png";

const blogPromotions = {
  8: { image: phoneBanner, label: "Shop iPhone 13 Series" },
  20: { image: noteBanner, label: "Shop Galaxy Note9" },
};

export default function BlogPromotion({ position }) {
  const promotion = blogPromotions[position];
  if (!promotion) return null;

  return (
    <Link className="blog-promotion" to="/shop">
      <img src={promotion.image} alt={promotion.label} loading="lazy" />
    </Link>
  );
}
