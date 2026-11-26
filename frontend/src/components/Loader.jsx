export function Spinner({ size = 20 }) {
  return <span className="spinner" style={{ width: size, height: size }} aria-hidden="true" />;
}

export function FullPageLoader() {
  return (
    <div className="full-page-loader" role="status">
      <Spinner size={36} />
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function SectionLoader({ label = 'Loading…' }) {
  return (
    <div className="section-loader" role="status">
      <Spinner />
      <span>{label}</span>
    </div>
  );
}
