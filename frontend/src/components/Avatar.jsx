import { initials } from '../utils/format';

// Same name always gets the same colour, so people are easy to recognise in threads.
const COLORS = ['#0f766e', '#7c3aed', '#c2410c', '#2563eb', '#be185d', '#15803d', '#b45309'];

function colorFor(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return COLORS[hash % COLORS.length];
}

export default function Avatar({ name, size = 32 }) {
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.4, background: colorFor(name) }}
      title={name}
    >
      {initials(name) || '?'}
    </span>
  );
}
