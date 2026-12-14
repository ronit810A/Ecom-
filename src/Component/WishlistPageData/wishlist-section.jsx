import { useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiChevronRight, FiHeart, FiTrash2 } from "react-icons/fi";
import { FaStar } from "react-icons/fa";
import { formatProductPrice } from "../ShopPageData/shop-products";
import { catalogProducts } from "../ProductPageData/product-catalog";

function WishlistSection({ wishlist, removeFavorites, changeQuantity, addToCart }) {
  const [selected, setSelected] = useState([]);
  const [message, setMessage] = useState("");
  const items = catalogProducts.filter(({ id }) => wishlist[id]);
  const allSelected = items.length > 0 && items.every(({ id }) => selected.includes(id));

  function removeItems(ids) {
    removeFavorites(ids);
    setSelected((current) => current.filter((id) => !ids.includes(id)));
    setMessage(ids.length === 1 ? "Item removed from wishlist." : `${ids.length} items removed from wishlist.`);
  }

  return (
    <section className="container wishlist-section" aria-labelledby="wishlist-title">
      <nav className="wishlist-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <FiChevronRight aria-hidden="true" />
        <span aria-current="page">Wishlist</span>
      </nav>

      <div className="wishlist-heading">
        <div className="wishlist-title-group">
          <span className="wishlist-heart"><FiHeart aria-hidden="true" /></span>
          <div>
            <h1 id="wishlist-title">My Wishlist</h1>
            <p>{items.length} {items.length === 1 ? "saved item" : "saved items"}</p>
          </div>
        </div>
        <Link className="wishlist-shop-link" to="/shop">
          <FiArrowLeft aria-hidden="true" /> Continue shopping
        </Link>
      </div>

      <p className={message ? "wishlist-status" : "visually-hidden"} role="status">{message}</p>

      {items.length === 0 ? (
        <div className="wishlist-empty">
          <FiHeart aria-hidden="true" />
          <h2>Your wishlist is empty</h2>
          <p>Tap the heart on a product in the shop to save it here.</p>
          <Link className="wishlist-cart-button" to="/shop">Go to shop</Link>
        </div>
      ) : (
        <div className="wishlist-panel">
          {selected.length > 0 && (
            <div className="wishlist-table-toolbar">
              <button className="wishlist-remove-selected" type="button" onClick={() => removeItems(selected)}>
                <FiTrash2 aria-hidden="true" /> Remove selected ({selected.length})
              </button>
            </div>
          )}
          <div className="wishlist-table-scroll" role="region" aria-label="Saved products" tabIndex={0}>
            <table className="wishlist-table">
              <thead>
                <tr>
                  <th scope="col">
                    <input
                      type="checkbox"
                      aria-label="Select all products"
                      checked={allSelected}
                      ref={(input) => {
                        if (input) input.indeterminate = selected.length > 0 && !allSelected;
                      }}
                      onChange={() => setSelected(allSelected ? [] : items.map(({ id }) => id))}
                    />
                  </th>
                  <th scope="col">Product</th>
                  <th scope="col">Price</th>
                  <th scope="col">Quantity</th>
                  <th scope="col">Stock status</th>
                  <th scope="col">Action</th>
                  <th scope="col">Remove</th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ id, name, image, price }) => (
                  <tr key={id}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Select ${name}`}
                        checked={selected.includes(id)}
                        onChange={(event) => setSelected(event.target.checked
                          ? [...selected, id]
                          : selected.filter((item) => item !== id))}
                      />
                    </td>
                    <td>
                      <div className="wishlist-product">
                        <Link to={`/shop/product/${id}`}>
                            <img src={image} alt={name} width="104" height="104" />
                          </Link>
                        <div>
                          <strong><Link className="product-name-link" to={`/shop/product/${id}`}>{name}</Link></strong>
                          <span className="wishlist-product-rating" aria-label="5 stars, 65 ratings">
                            {[1, 2, 3, 4, 5].map((star) => <FaStar key={star} aria-hidden="true" />)}
                            <small aria-hidden="true">(65)</small>
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="wishlist-price">{formatProductPrice(price)}</td>
                    <td>
                      <div className="wishlist-quantity">
                        <button type="button" aria-label={`Decrease quantity of ${name}`} disabled={wishlist[id] === 1} onClick={() => changeQuantity(id, -1)}>
                          −
                        </button>
                        <output aria-label={`Quantity of ${name}`}>{wishlist[id]}</output>
                        <button type="button" aria-label={`Increase quantity of ${name}`} disabled={wishlist[id] === 99} onClick={() => changeQuantity(id, 1)}>
                          +
                        </button>
                      </div>
                    </td>
                    <td><span className="wishlist-stock">In stock</span></td>
                    <td>
                      <button className="wishlist-cart-button" type="button" onClick={() => {
                        addToCart(id, wishlist[id]);
                        setMessage(`${name} × ${wishlist[id]} added to cart.`);
                      }}>
                        Add to cart
                      </button>
                    </td>
                    <td>
                      <button
                        className="wishlist-remove"
                        type="button"
                        aria-label={`Remove ${name}`}
                        onClick={() => removeItems([id])}
                      >
                        <FiTrash2 aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export default WishlistSection;
