import { Link } from 'react-router-dom';
import './Button.css';

const SIZE_TEXT_CLASS = {
  xs: 'label-lg',
  sm: 'label-lg',
  md: 'body-lg',
  lg: 'headline-sm',
  xl: 'headline-lg',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'sm',
  to,
  icon,
  type = 'button',
  className = '',
  ...props
}) {
    const textClass = SIZE_TEXT_CLASS[size] || 'label-lg';
    const classes = `btn btn--${variant} btn--${size} ${textClass} ${className}`.trim();

    const content = (
        <>
        {icon && <span className="btn__icon">{icon}</span>}
        <span>{children}</span>
        </>
    );

    if (to) {
        return (
        <Link to={to} className={classes} {...props}>
            {content}
        </Link>
        );
    }

    return (
        <button type={type} className={classes} {...props}>
        {content}
        </button>
    );
}