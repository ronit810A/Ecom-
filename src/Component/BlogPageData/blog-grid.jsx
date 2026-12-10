import { Fragment } from "react";
import BlogPromotion from "./blog-promotions";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

export default function BlogGrid({ posts }) {
  return (
    <div className="blog-grid">
      {posts.map((post, index) => (
        <Fragment key={post.id}>
          <BlogPromotion position={index} />
          <article className="blog-card">
            <img src={post.image} alt="" loading="lazy" />
            <div className="blog-card-content">
              <span className="blog-card-category">{post.category}</span>
              <details>
                <summary><h2>{post.title}</h2></summary>
                <p>{post.excerpt}</p>
              </details>
              <time dateTime={post.date}>{dateFormat.format(new Date(post.date))}</time>
            </div>
          </article>
        </Fragment>
      ))}
    </div>
  );
}

