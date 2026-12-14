import { products } from "../ShopPageData/shop-products";
import { dealProducts, promoProducts, sellerProducts, topSellingProducts, trendingProducts } from "../HomePageData/home-products";

export const catalogProducts = [
  ...products,
  ...sellerProducts,
  ...trendingProducts,
  ...dealProducts,
  ...topSellingProducts,
  ...promoProducts,
];
