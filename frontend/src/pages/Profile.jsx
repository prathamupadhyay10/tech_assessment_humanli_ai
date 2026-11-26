import { useState } from 'react';
import { authApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import FormField, { mapApiErrors } from '../components/FormField';
import { Spinner } from '../components/Loader';
import Avatar from '../components/Avatar';
import { RoleBadge } from '../components/Badges';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { formatDate } from '../utils/format';

export default function Profile() {
  useDocumentTitle('Profile');
  const { user, setUser, saveSession } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user.name);
  const [savingName, setSavingName] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPw, setSavingPw] = useState(false);

  const saveName = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return toast.error('Name should be at least 2 characters');
    setSavingName(true);
    try {
      const res = await authApi.updateProfile({ name: name.trim() });
      setUser(res.data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingName(false);
    }
    return undefined;
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    setPwErrors({});
    try {
      const res = await authApi.changePassword(pw);
      // Server issues a fresh token because old ones stop working after a password change.
      saveSession(res.data);
      setPw({ currentPassword: '', newPassword: '' });
      toast.success('Password changed');
    } catch (err) {
      setPwErrors(mapApiErrors(err.errors));
      if (!err.errors?.length) toast.error(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="narrow stack-lg">
      <div className="page-header">
        <h1>Your profile</h1>
      </div>

      <section className="card profile-head">
        <Avatar name={user.name} size={56} />
        <div>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          <p className="muted small">
            <RoleBadge role={user.role} /> Member since {formatDate(user.createdAt)}
          </p>
        </div>
      </section>

      <form className="card" onSubmit={saveName}>
        <h2 className="card-title">Personal details</h2>
        <FormField label="Full name" htmlFor="profile-name">
          <input id="profile-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={savingName || name.trim() === user.name}>
            {savingName && <Spinner size={14} />}
            Save
          </button>
        </div>
      </form>

      <form className="card" onSubmit={savePassword}>
        <h2 className="card-title">Change password</h2>
        <div className="form-row">
          <FormField label="Current password" htmlFor="currentPassword" error={pwErrors.currentPassword}>
            <input
              id="currentPassword"
              type="password"
              className="input"
              autoComplete="current-password"
              value={pw.currentPassword}
              onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))}
            />
          </FormField>
          <FormField
            label="New password"
            htmlFor="newPassword"
            error={pwErrors.newPassword}
            hint="8+ characters, letters and numbers"
          >
            <input
              id="newPassword"
              type="password"
              className="input"
              autoComplete="new-password"
              value={pw.newPassword}
              onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))}
            />
          </FormField>
        </div>
        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={savingPw || !pw.currentPassword || !pw.newPassword}
          >
            {savingPw && <Spinner size={14} />}
            Update password
          </button>
        </div>
      </form>
    </div>
  );
}
