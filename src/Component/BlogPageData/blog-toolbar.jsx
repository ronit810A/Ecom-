export default function BlogToolbar({ first, last, total, sort, pageSize, onSort, onPageSize }) {
  return (
    <header className="blog-toolbar">
      <h1>Blog</h1>
      <div className="blog-controls">
        <p aria-live="polite">Showing {first}–{last} of {total} posts</p>
        <label>
          Sort by
          <select value={sort} onChange={(event) => onSort(event.target.value)}>
            <option value="latest">Latest posts</option>
            <option value="oldest">Oldest posts</option>
          </select>
        </label>
        <label>
          Show
          <select value={pageSize} onChange={(event) => onPageSize(Number(event.target.value))}>
            <option value={8}>8 posts</option>
            <option value={12}>12 posts</option>
            <option value={16}>16 posts</option>
            <option value={24}>24 posts</option>
          </select>
        </label>
      </div>
    </header>
  );
}
