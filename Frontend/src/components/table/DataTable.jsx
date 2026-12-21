import { useMemo, useState } from "react";
import { flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { DndContext, closestCenter } from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy, arrayMove, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Pin, GripVertical, Download, RefreshCw, SlidersHorizontal } from "lucide-react";

function DraggableHeader({ header, onTogglePin }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: header.id });
  const pinned = header.column.columnDef.meta?.pinned;
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    position: pinned ? "sticky" : "relative",
    left: pinned === "left" ? 0 : undefined,
    zIndex: pinned ? 20 : 1,
  };

  return (
    <th
      ref={setNodeRef}
      style={style}
      className="px-3.5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-b border-[var(--border-hairline)] whitespace-nowrap"
    >
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab opacity-55 hover:opacity-100"
          aria-label="Reorder column"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <span>{flexRender(header.column.columnDef.header, header.getContext())}</span>
        <button
          type="button"
          onClick={() => onTogglePin(header.id)}
          className={`ml-auto ${pinned ? "text-[var(--accent-primary)]" : "opacity-40 hover:opacity-100"}`}
          aria-label="Pin column"
        >
          <Pin className="w-3.5 h-3.5" />
        </button>
      </div>
    </th>
  );
}

export function DataTable({
  columns,
  data,
  loading,
  onRefresh,
  onExportCsv,
  columnOrder,
  onColumnOrderChange,
  onTogglePin,
}) {
  const [columnVisibility, setColumnVisibility] = useState({});
  const [showColPicker, setShowColPicker] = useState(false);

  const orderedColumns = useMemo(() => {
    if (!columnOrder?.length) return columns;
    const map = new Map(columns.map((c) => [c.accessorKey || c.id, c]));
    return [
      ...columnOrder.map((k) => map.get(k)).filter(Boolean),
      ...columns.filter((c) => !columnOrder.includes(c.accessorKey || c.id)),
    ];
  }, [columns, columnOrder]);

  const table = useReactTable({
    data: data || [],
    columns: orderedColumns,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
  });

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const ids = table.getAllLeafColumns().map((c) => c.id);
    onColumnOrderChange?.(arrayMove(ids, ids.indexOf(active.id), ids.indexOf(over.id)));
  };

  return (
    <div className="card-surface rounded-2xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowColPicker((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Columns
          </button>
          {showColPicker && (
            <div className="flex flex-wrap gap-1.5">
              {table.getAllLeafColumns().map((col) => (
                <label
                  key={col.id}
                  className="text-[11px] flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={col.getIsVisible()}
                    onChange={col.getToggleVisibilityHandler()}
                  />
                  {col.id}
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          )}
          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium bg-[var(--accent-primary)] text-white hover:opacity-95 transition"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <table className="w-full border-collapse tabular-nums">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <SortableContext
                  key={hg.id}
                  items={hg.headers.map((h) => h.id)}
                  strategy={horizontalListSortingStrategy}
                >
                  <tr>
                    {hg.headers.map((h) => (
                      <DraggableHeader key={h.id} header={h} onTogglePin={onTogglePin} />
                    ))}
                  </tr>
                </SortableContext>
              ))}
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={orderedColumns.length} className="p-3">
                      <div className="h-5 rounded-lg bg-[var(--bg-subtle)] animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={orderedColumns.length} className="p-10 text-center text-sm text-[var(--text-secondary)]">
                    No records found.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]/60 transition"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3.5 py-2.5 text-sm whitespace-nowrap">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </DndContext>
      </div>
    </div>
  );
}
