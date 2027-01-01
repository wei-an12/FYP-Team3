import "./KpiCard.css";

export default function KpiCard({
  label,
  value,
  icon,
  tone = "primary",
}) {
  return (
    <div className={`kpi-card kpi-card--${tone}`}>
      <div className="kpi-card__badge" aria-hidden="true">
        {icon}
      </div>
      <div className="kpi-card__meta">
        <span className="body-sm kpi-card__label">{label}</span>
        <strong className="headline-sm kpi-card__value">{value}</strong>
      </div>
    </div>
  );
}
