import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AuthLayout from '../components/AuthLayout';
import FormField, { mapApiErrors } from '../components/FormField';
import { Spinner } from '../components/Loader';
import useDocumentTitle from '../hooks/useDocumentTitle';

function validate({ name, email, password, confirmPassword }) {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Name should be at least 2 characters';
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Enter a valid email address';
  if (password.length < 8) errors.password = 'Use at least 8 characters';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = 'Include at least one letter and one number';
  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

export default function Register() {
  useDocumentTitle('Create account');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((err) => ({ ...err, [e.target.name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    setError('');
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      toast.success('Account created. You can raise your first ticket now.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(mapApiErrors(err.errors));
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert-error">{error}</div>}

        <FormField label="Full name" htmlFor="name" error={errors.name}>
          <input
            id="name"
            name="name"
            className="input"
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            autoFocus
          />
        </FormField>

        <FormField label="Email" htmlFor="email" error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            className="input"
            autoComplete="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={handleChange}
          />
        </FormField>

        <div className="form-row">
          <FormField
            label="Password"
            htmlFor="password"
            error={errors.password}
            hint="8+ characters, letters and numbers"
          >
            <input
              id="password"
              name="password"
              type="password"
              className="input"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
            />
          </FormField>

          <FormField label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword}>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              className="input"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange}
            />
          </FormField>
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading && <Spinner size={14} />}
          Create account
        </button>
      </form>
    </AuthLayout>
  );
}
