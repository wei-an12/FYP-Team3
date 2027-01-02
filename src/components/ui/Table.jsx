import './Table.css';

function getRowKey(row, rowKey, index) {
  if (typeof rowKey === 'function') {
    return rowKey(row, index);
  }
  return row?.[rowKey] ?? index;
}

function getAlignmentClass(align) {
  if (align === 'center') return 'is-center';
  if (align === 'right') return 'is-right';
  return '';
}

function getWidthStyle(width) {
  if (width === undefined || width === null || width === '') return undefined;
  return { width: typeof width === 'number' ? `${width}px` : width };
}

export default function Table({
  columns = [],
  data = [],
  rowKey = 'id',
  loading = false,
  loadingMessage = 'Loading...',
  emptyState = 'No records found.',
  onRowClick,
  minWidth,
  ariaLabel,
  ariaLabelledBy,
  className = '',
  tableClassName = '',
  rowClassName,
}) {
  const isInteractive = typeof onRowClick === 'function';
  const colSpan = Math.max(columns.length, 1);

  const tableStyle =
    minWidth !== undefined && minWidth !== null && minWidth !== ''
      ? { minWidth: typeof minWidth === 'number' ? `${minWidth}px` : minWidth }
      : undefined;

  const handleRowKeyDown = (event, row, index) => {
    if (!isInteractive || event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onRowClick(row, event, index);
    }
  };

  return (
    <div className={['ui-table', className].filter(Boolean).join(' ')}>
      <table
        className={['ui-table__table', tableClassName].filter(Boolean).join(' ')}
        style={tableStyle}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-busy={loading || undefined}
      >
        <thead>
          <tr>
            {columns.map((col, colIndex) => {
              const key = col.key ?? colIndex;
              return (
                <th
                  key={key}
                  scope="col"
                  style={getWidthStyle(col.width)}
                  className={[
                    'ui-table__th',
                    getAlignmentClass(col.align),
                    col.headerClassName,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {col.header}
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <tr>
              <td colSpan={colSpan} className="ui-table__state body-md">
                {loadingMessage}
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={colSpan} className="ui-table__state body-md">
                {emptyState}
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => {
              const extraRowClass =
                typeof rowClassName === 'function'
                  ? rowClassName(row, rowIndex)
                  : rowClassName;

              return (
                <tr
                  key={getRowKey(row, rowKey, rowIndex)}
                  className={[
                    'ui-table__row',
                    isInteractive ? 'is-clickable' : '',
                    extraRowClass,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  tabIndex={isInteractive ? 0 : undefined}
                  onClick={
                    isInteractive
                      ? (event) => onRowClick(row, event, rowIndex)
                      : undefined
                  }
                  onKeyDown={
                    isInteractive
                      ? (event) => handleRowKeyDown(event, row, rowIndex)
                      : undefined
                  }
                >
                  {columns.map((col, colIndex) => {
                    const key = col.key ?? colIndex;
                    const content = col.render
                      ? col.render(row, rowIndex)
                      : row?.[col.key] ?? '—';

                    return (
                      <td
                        key={key}
                        className={[
                          'ui-table__td',
                          getAlignmentClass(col.align),
                          col.className,
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {content}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}