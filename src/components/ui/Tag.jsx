import './Tag.css';

const VARIANT_CLASS = {
  tonal: 'tag--tonal',
  filled: 'tag--filled',
  outlined: 'tag--outlined',
};

const COLOR_CLASS = {
  primary: 'tag--color-primary',
  secondary: 'tag--color-secondary',
  error: 'tag--color-error',
};

const COLOR_TOKEN = {
  primary: 'var(--color-primary)',
  secondary: 'var(--color-secondary)',
  error: 'var(--color-error)',
};

const SIZE_TEXT_CLASS = {
  sm: 'label-sm',
  md: 'label-md',
  lg: 'label-lg',
};

const SHAPE_CLASS = {
  rounded: 'tag--rounded',
  pill: 'tag--pill',
};

export default function Tag({
  children,
  variant = 'tonal',
  color = 'primary',
  onColor,
  size = 'md',
  shape = 'rounded',
  icon,
  className = '',
  style,
  ...props
}) {
  const variantClass = Object.hasOwn(VARIANT_CLASS, variant)
    ? VARIANT_CLASS[variant]
    : VARIANT_CLASS.tonal;
  const isPresetColor = Object.hasOwn(COLOR_CLASS, color);
  const colorClass = isPresetColor ? COLOR_CLASS[color] : 'tag--color-custom';
  const sizeClass = Object.hasOwn(SIZE_TEXT_CLASS, size) ? `tag--${size}` : 'tag--md';
  const textClass = SIZE_TEXT_CLASS[size] || SIZE_TEXT_CLASS.md;
  const shapeClass = Object.hasOwn(SHAPE_CLASS, shape)
    ? SHAPE_CLASS[shape]
    : SHAPE_CLASS.rounded;

  const resolvedOnColor =
    onColor && Object.hasOwn(COLOR_TOKEN, onColor) ? COLOR_TOKEN[onColor] : onColor;

  const classes = [
    'tag',
    variantClass,
    colorClass,
    sizeClass,
    shapeClass,
    textClass,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const mergedStyle = {
    ...(!isPresetColor && color ? { '--tag-color': color } : {}),
    ...(resolvedOnColor
      ? { '--tag-on-color': resolvedOnColor, '--tag-fg': resolvedOnColor }
      : {}),
    ...style,
  };

  return (
    <span className={classes} style={mergedStyle} {...props}>
      {icon && (
        <span className="tag__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children != null && children !== '' && <span>{children}</span>}
    </span>
  );
}