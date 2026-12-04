import Icon from './Icon.jsx';

export default function EmptyState({ title, description, action }) {
  return <div className="empty-state">
    <span className="empty-icon"><Icon name="bookOpen" size={23} /></span>
    <h3>{title}</h3>
    {description && <p>{description}</p>}
    {action}
  </div>;
}
