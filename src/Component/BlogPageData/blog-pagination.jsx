export default function BlogPagination({ page, pageCount, onPageChange }) {
  return (
    <nav className="blog-pagination" aria-label="Blog pages">
      <button type="button" disabled={page === 1} onClick={() => onPageChange(page - 1)}>
        Previous
      </button>
      {Array.from({ length: pageCount }, (_, index) => {
        const number = index + 1;
        return (
          <button
            type="button"
            key={number}
            aria-label={`Page ${number}`}
            aria-current={number === page ? "page" : undefined}
            onClick={() => onPageChange(number)}
          >
            {number}
          </button>
        );
      })}
      <button type="button" disabled={page === pageCount} onClick={() => onPageChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}
