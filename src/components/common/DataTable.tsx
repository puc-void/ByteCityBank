import React from 'react';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  className?: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  selectedRowId?: string | null;
  onRowClick?: (row: T) => void;
  minWidthClass?: string;
  emptyMessage?: string;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  selectedRowId,
  onRowClick,
  minWidthClass = 'min-w-[780px]',
  emptyMessage = 'No records available.',
}: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className={`table table-sm w-full ${minWidthClass} text-left text-xs`}>
        <thead className="border-b border-[#3D3446]/80 bg-[#211B28] text-[10px] font-semibold uppercase tracking-wider text-[#887D8A]">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-4 py-2.5 font-semibold ${
                  col.align === 'right' ? 'text-right' : 'text-left'
                } ${col.className ?? ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#3D3446]/50">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-xs text-[#887D8A]">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const id = rowKey(row);
              const isSelected = selectedRowId === id;
              return (
                <tr
                  key={id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition-colors ${onRowClick ? 'cursor-pointer' : ''} ${
                    isSelected
                      ? 'bg-[#302A36] ring-1 ring-inset ring-[#FF6B9D]/60'
                      : 'hover:bg-[#302A36]/75'
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-2.5 ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      } ${col.className ?? ''}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
