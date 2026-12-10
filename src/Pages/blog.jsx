import { useRef, useState } from "react";
import BlogToolbar from "../Component/BlogPageData/blog-toolbar";
import BlogGrid from "../Component/BlogPageData/blog-grid";
import BlogPagination from "../Component/BlogPageData/blog-pagination";
import { blogPosts } from "../Component/BlogPageData/blog-posts";
import "../Css/blog.css";

export default function Blog() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const [sort, setSort] = useState("latest");
  const pageTop = useRef(null);
  const sortedPosts = [...blogPosts].sort((firstPost, secondPost) =>
    sort === "latest"
      ? secondPost.date.localeCompare(firstPost.date)
      : firstPost.date.localeCompare(secondPost.date)
  );
  const start = (page - 1) * pageSize;
  const posts = sortedPosts.slice(start, start + pageSize);

  function changePage(nextPage) {
    if (nextPage === page) return;
    setPage(nextPage);
    pageTop.current.focus({ preventScroll: true });
    pageTop.current.scrollIntoView();
  }

  return (
    <main className="blog-page">
      <div className="container blog-container" ref={pageTop} tabIndex={-1}>
        <BlogToolbar
          first={start + 1}
          last={start + posts.length}
          total={blogPosts.length}
          sort={sort}
          pageSize={pageSize}
          onSort={(value) => {
            setSort(value);
            setPage(1);
          }}
          onPageSize={(value) => {
            setPageSize(value);
            setPage(1);
          }}
        />
        <BlogGrid posts={posts} />
        <BlogPagination
          page={page}
          pageCount={Math.ceil(blogPosts.length / pageSize)}
          onPageChange={changePage}
        />
      </div>
    </main>
  );
}
