import { Link } from 'react-router-dom';

export function SettingsNav({ active }) {
  const items = [
    { key: 'profile', label: 'Builder Profile & Skills', to: '/settings/profile' },
    { key: 'account', label: 'Security & Account', to: '/settings/account' },
    { key: 'notifications', label: 'Notifications', to: '/notifications' },
  ];
  return (
    <nav
      aria-label="Settings sections"
      className="flex flex-wrap gap-2 border-b border-[var(--border-hairline)] pb-4"
    >
      {items.map((item) => (
        <Link
          key={item.key}
          to={item.to}
          aria-current={active === item.key ? 'page' : undefined}
          className={`rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors ${
            active === item.key
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
