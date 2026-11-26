import Icon from './Icon';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <section className="auth-aside" aria-hidden="true">
        <div className="auth-aside-inner">
          <span className="brand-mark brand-mark-lg">
            <Icon name="ticket" size={26} />
          </span>
          <h2>Support that actually gets back to you.</h2>
          <p>Raise a ticket, follow every update, and talk to the support team in one place.</p>
          <ul className="auth-points">
            <li>
              <Icon name="check" size={16} /> Track the status of every request
            </li>
            <li>
              <Icon name="check" size={16} /> Get notified when something changes
            </li>
            <li>
              <Icon name="check" size={16} /> Full history of every conversation
            </li>
          </ul>
        </div>
      </section>

      <section className="auth-main">
        <div className="auth-card">
          <div className="auth-brand-mobile">
            <span className="brand-mark">
              <Icon name="ticket" size={18} />
            </span>
            <span className="brand-name">Helpdesk</span>
          </div>
          <h1>{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          {children}
          {footer && <p className="auth-footer">{footer}</p>}
        </div>
      </section>
    </div>
  );
}
