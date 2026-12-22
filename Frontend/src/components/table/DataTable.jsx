import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  arrayMove,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "framer-motion";
import {
  GripVertical,
  Pin,
  Download,
  RefreshCw,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Eye,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

function DraggableHeader({
  header,
  onTogglePin,
  sortField,
  sortDir,
  onSortChange,
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({
      id: header.id,
    });
  const pinned = header.column.columnDef.meta?.pinned;
  const isSorted = sortField === header.id;
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    position: pinned ? "sticky" : "relative",
    left: pinned === "left" ? 0 : undefined,
    zIndex: pinned ? 30 : 10,
  };

  return (
    <th
      ref={setNodeRef}
      style={style}
      className="px-4 py-3 text-left text-[10.5px] font-bold uppercase tracking-wider bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-b border-[var(--border-hairline)] whitespace-nowrap sticky top-0"
    >
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab opacity-45 hover:opacity-100 touch-none"
          title="Drag to reorder column"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            if (!onSortChange) return;
            const nextDir = isSorted && sortDir === "asc" ? "desc" : "asc";
            onSortChange(header.id, nextDir);
          }}
          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition"
          title="Sort on backend"
        >
          <span>
            {flexRender(header.column.columnDef.header, header.getContext())}
          </span>
          {isSorted ? (
            sortDir === "asc" ? (
              <ArrowUp className="w-3 h-3 text-[#1b4332] dark:text-[#52b788]" />
            ) : (
              <ArrowDown className="w-3 h-3 text-[#1b4332] dark:text-[#52b788]" />
            )
          ) : (
            <ArrowUpDown className="w-3 h-3 opacity-40" />
          )}
        </button>
        {onTogglePin && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(header.id);
            }}
            className={`ml-auto transition ${
              pinned
                ? "text-[#1b4332] dark:text-[#52b788]"
                : "opacity-30 hover:opacity-90"
            }`}
            title="Pin column left"
          >
            <Pin className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </th>
  );
}

export function DataTable({
  columns = [],
  data = [],
  loading = false,
  onRefresh,
  onOpenImportExport,
  onRowClick,
  columnOrder = [],
  onColumnOrderChange,
  columnVisibility = {},
  onColumnVisibilityChange,
  onTogglePin,
  sortField = "",
  sortDir = "desc",
  onSortChange,
  page = 1,
  limit = 10,
  total = 0,
  onPageChange,
  onLimitChange,
}) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const orderedColumns = useMemo(() => {
    if (!Array.isArray(columnOrder) || columnOrder.length === 0) return columns;
    const map = new Map(columns.map((c) => [c.accessorKey || c.id, c]));
    return [
      ...columnOrder.map((k) => map.get(k)).filter(Boolean),
      ...columns.filter((c) => !columnOrder.includes(c.accessorKey || c.id)),
    ];
  }, [columns, columnOrder]);

  const safeData = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const table = useReactTable({
    data: safeData,
    columns: orderedColumns,
    state: { columnVisibility },
    onColumnVisibilityChange: (updater) => {
      const next =
        typeof updater === "function" ? updater(columnVisibility) : updater;
      onColumnVisibilityChange?.(next);
    },
    getCoreRowModel: getCoreRowModel(),
  });

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const ids = table.getAllLeafColumns().map((c) => c.id);
    const oldIdx = ids.indexOf(active.id);
    const newIdx = ids.indexOf(over.id);
    if (oldIdx !== -1 && newIdx !== -1) {
      onColumnOrderChange?.(arrayMove(ids, oldIdx, newIdx));
    }
  };

  const colSpanCount = (orderedColumns.length || 1) + (onRowClick ? 1 : 0);
  const totalPages = Math.max(
    1,
    Math.ceil((total || safeData.length) / (limit || 10)),
  );
  const pageNumbers = useMemo(() => {
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, start + 4);
    const arr = [];
    for (let i = start; i <= end; i += 1) arr.push(i);
    return arr;
  }, [page, totalPages]);

  return (
    <div className="apex-card overflow-hidden flex flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border-hairline)] shrink-0">
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPickerOpen((o) => !o)}
            className="btn-ghost px-3 py-1.5 text-xs"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#1b4332] dark:text-[#52b788]" />
            <span>Columns</span>
          </button>

          <AnimatePresence>
            {pickerOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="absolute left-0 top-10 z-40 w-56 apex-card p-2 shadow-xl space-y-0.5"
              >
                {table.getAllLeafColumns().map((col) => {
                  const visible = col.getIsVisible();
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={col.getToggleVisibilityHandler()}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs hover:bg-[var(--bg-subtle)] transition"
                    >
                      <span className="capitalize">{col.id}</span>
                      {visible && (
                        <Check className="w-3.5 h-3.5 text-[#1b4332] dark:text-[#52b788]" />
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="btn-ghost px-3 py-1.5 text-xs"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          )}
          {onOpenImportExport && (
            <button
              type="button"
              onClick={onOpenImportExport}
              className="btn-pine px-3.5 py-1.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Import / Export</span>
            </button>
          )}
        </div>
      </div>

      {/* Fixed-height Body Container (10 rows visible, internal scroll if limit > 10) */}
      <div className="overflow-x-auto overflow-y-auto h-[480px]">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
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
                      <DraggableHeader
                        key={h.id}
                        header={h}
                        onTogglePin={onTogglePin}
                        sortField={sortField}
                        sortDir={sortDir}
                        onSortChange={onSortChange}
                      />
                    ))}
                    {onRowClick && (
                      <th className="px-4 py-3 text-right text-[10.5px] font-bold uppercase tracking-wider bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-b border-[var(--border-hairline)] sticky top-0 z-10">
                        Inspect
                      </th>
                    )}
                  </tr>
                </SortableContext>
              ))}
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="h-[44px]">
                    <td colSpan={colSpanCount} className="px-4 py-2">
                      <div className="h-5 rounded-lg bg-[var(--bg-subtle)] animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={colSpanCount}
                    className="py-20 px-4 text-center text-sm text-[var(--text-secondary)]"
                  >
                    No records matched the current filter.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    onClick={() => onRowClick?.(row.original)}
                    className={`h-[44px] border-b border-[var(--border-hairline)] transition ${
                      idx % 2 === 1 ? "bg-[var(--bg-subtle)]/25" : ""
                    } hover:bg-[#1b4332]/[0.05] dark:hover:bg-[#52b788]/[0.08] ${
                      onRowClick ? "cursor-pointer" : ""
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="px-4 py-2.5 text-sm whitespace-nowrap"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                    {onRowClick && (
                      <td className="px-4 py-2.5 text-right text-[var(--text-secondary)]">
                        <Eye className="w-4 h-4 inline hover:text-[#1b4332] dark:hover:text-[#52b788]" />
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </DndContext>
      </div>

      {/* Animated Pagination Footer */}
      {onPageChange && (
        <div className="px-4 py-3 border-t border-[var(--border-hairline)] bg-[var(--bg-sidebar)] flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-[var(--text-secondary)]">
            <span>
              Showing{" "}
              <strong className="text-[var(--text-primary)]">
                {total === 0 ? 0 : (page - 1) * limit + 1}–
                {Math.min(page * limit, total)}
              </strong>{" "}
              of <strong className="text-[var(--text-primary)]">{total}</strong>
            </span>
            {onLimitChange && (
              <div className="flex items-center gap-1 bg-[var(--bg-subtle)] p-0.5 rounded-lg">
                {[10, 25, 50].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onLimitChange(sz)}
                    className={`px-2 py-0.5 rounded-md font-semibold transition-all ${
                      limit === sz
                        ? "bg-[#1b4332] text-white shadow-sm"
                        : "hover:text-[var(--text-primary)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(1)}
              className="p-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 transition"
              title="First page"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              className="p-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 transition"
              title="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-0.5 px-1">
              {pageNumbers.map((num) => (
                <motion.button
                  key={num}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => onPageChange(num)}
                  className="relative w-8 h-8 rounded-lg text-xs font-semibold transition flex items-center justify-center"
                >
                  {page === num && (
                    <motion.span
                      layoutId="activePagePill"
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 30,
                      }}
                      className="absolute inset-0 rounded-lg bg-[#1b4332] shadow-sm"
                    />
                  )}
                  <span
                    className={`relative z-10 ${
                      page === num
                        ? "text-white"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {num}
                  </span>
                </motion.button>
              ))}
            </div>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              className="p-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 transition"
              title="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(totalPages)}
              className="p-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 transition"
              title="Last page"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
