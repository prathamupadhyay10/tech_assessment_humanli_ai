import { useState } from 'react';
import FormField, { mapApiErrors } from './FormField';
import { Spinner } from './Loader';
import { CATEGORIES, PRIORITIES } from '../utils/constants';

const LIMITS = { title: [5, 120], description: [10, 5000] };

function validate(values) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();

  if (!title) errors.title = 'Give your ticket a short title';
  else if (title.length < LIMITS.title[0]) errors.title = `Title must be at least ${LIMITS.title[0]} characters`;

  if (!description) errors.description = 'Describe the problem so we can help';
  else if (description.length < LIMITS.description[0])
    errors.description = `Please add a little more detail (at least ${LIMITS.description[0]} characters)`;

  return errors;
}

const EMPTY = { title: '', description: '', category: 'general', priority: 'medium' };

export default function TicketForm({ initialValues = EMPTY, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((err) => ({ ...err, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    setFormError('');
    try {
      await onSubmit({
        ...values,
        title: values.title.trim(),
        description: values.description.trim(),
      });
    } catch (err) {
      setErrors(mapApiErrors(err.errors));
      setFormError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <form className="card form-card" onSubmit={handleSubmit} noValidate>
      {formError && <div className="alert alert-error">{formError}</div>}

      <FormField
        label="Title"
        htmlFor="title"
        error={errors.title}
        counter={<span className="char-count">{values.title.length}/{LIMITS.title[1]}</span>}
      >
        <input
          id="title"
          name="title"
          className="input"
          placeholder="e.g. Unable to download my invoice"
          value={values.title}
          onChange={handleChange}
          maxLength={LIMITS.title[1]}
          autoFocus
        />
      </FormField>

      <div className="form-row">
        <FormField label="Category" htmlFor="category">
          <select id="category" name="category" className="input" value={values.category} onChange={handleChange}>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Priority" htmlFor="priority" hint="How badly is this blocking you?">
          <select id="priority" name="priority" className="input" value={values.priority} onChange={handleChange}>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField
        label="Description"
        htmlFor="description"
        error={errors.description}
        hint="Steps to reproduce, what you expected, and what actually happened."
        counter={<span className="char-count">{values.description.length}/{LIMITS.description[1]}</span>}
      >
        <textarea
          id="description"
          name="description"
          className="input"
          rows={7}
          value={values.description}
          onChange={handleChange}
          maxLength={LIMITS.description[1]}
        />
      </FormField>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting && <Spinner size={14} />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
