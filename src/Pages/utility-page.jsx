import { Link } from "react-router-dom";
import "../Css/utility-page.css";

const pageCopy = {
  "/about-us": {
    title: "About Us",
    description:
      "Ecom brings trusted technology shops and useful products together in one easy-to-browse marketplace.",
  },
  "/contact-us": {
    title: "Contact Us",
    description:
      "Our support team is here to help with orders, products, and marketplace questions.",
  },
  "/terms-and-conditions": {
    title: "Term and Condition",
    description:
      "Review the terms that apply when browsing and using the Ecom marketplace.",
  },
  "/register": {
    title: "Register",
    description:
      "Create an Ecom account to keep track of your shopping and discover more from our vendors.",
  },
  "/login": {
    title: "Login",
    description:
      "Sign in to your Ecom account to continue to your shopping experience.",
  },
  "/blog": {
    title: "Blog",
    description:
      "Explore news, ideas, and helpful guides from the Ecom marketplace.",
  },
  "/404": {
    title: "Error 404",
    description: "Sorry, the page you are looking for could not be found.",
  },
};

function UtilityPage({ page = "/404" }) {
  const { title, description } = pageCopy[page] ?? pageCopy["/404"];

  return (
    <main className="utility-page">
      <div className="utility-page-breadcrumb">
        <div className="container">
          <Link to="/">Home</Link>
          <span>›</span>
          <span aria-current="page">{title}</span>
        </div>
      </div>
      <section className="container utility-page-content">
        <span className="shop-eyebrow">WELCOME TO ECOM</span>
        <h1>{title}</h1>
        <p>{description}</p>
        <div className="utility-page-actions">
          <Link to="/">Back to home</Link>
          <Link to="/shop">Explore the shop</Link>
        </div>
      </section>
    </main>
  );
}

export default UtilityPage;
