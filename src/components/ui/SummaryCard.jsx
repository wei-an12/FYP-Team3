import './SummaryCard.css';

export default function SummaryCard({
  title,
  value,
  icon,
}) {
  return (
    <div className="summary-card">
      <div className="summary-card__icon">
        {icon}
      </div>

      <div className="summary-card__content">
        <p className="summary-card__title">{title}</p>
        <h2 className="summary-card__value">{value}</h2>
      </div>
    </div>
  );
}