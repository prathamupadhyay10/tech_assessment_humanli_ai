import { humanize } from '../utils/format';

export function StatusBadge({ status }) {
  return <span className={`badge status-${status}`}>{humanize(status)}</span>;
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`badge priority-${priority}`}>
      <span className="priority-dot" aria-hidden="true" />
      {humanize(priority)}
    </span>
  );
}

export function RoleBadge({ role }) {
  return <span className={`badge role-${role}`}>{role === 'admin' ? 'Support' : 'User'}</span>;
}
