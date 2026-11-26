export default function FormField({ label, htmlFor, error, hint, children, counter }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      {label && (
        <div className="field-label-row">
          <label htmlFor={htmlFor}>{label}</label>
          {counter}
        </div>
      )}
      {children}
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="field-hint">{hint}</p>
      )}
    </div>
  );
}

// Turns the API's [{ field, message }] list into { field: message }.
export function mapApiErrors(errors = []) {
  return errors.reduce((acc, { field, message }) => {
    if (!acc[field]) acc[field] = message;
    return acc;
  }, {});
}
