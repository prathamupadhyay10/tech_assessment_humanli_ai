import Icon from './Icon';

export default function Pagination({ meta, onChange }) {
  if (!meta || meta.totalPages <= 1) return null;
  const { page, totalPages, total, limit } = meta;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="pagination-info">
        {from}–{to} of {total}
      </span>
      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={!meta.hasPrevPage}
          onClick={() => onChange(page - 1)}
        >
          <Icon name="chevronLeft" size={16} />
          <span className="hide-xs">Prev</span>
        </button>
        <span className="pagination-page">
          Page {page} / {totalPages}
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={!meta.hasNextPage}
          onClick={() => onChange(page + 1)}
        >
          <span className="hide-xs">Next</span>
          <Icon name="chevronRight" size={16} />
        </button>
      </div>
    </nav>
  );
}
