import { useEffect, useMemo, useRef, useState } from "react";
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
  Settings,
  Search,
  X,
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

const INSPECT_COL_ID = "__inspect";

function getStickyMeta(pinned, offset = 0, isEdge = false, isHeader = false) {
  if (pinned === "left") {
    return {
      style: {
        position: "sticky",
        left: `${offset}px`,
        zIndex: isHeader ? 35 : 25,
      },
      className: isEdge
        ? "border-r-2 border-r-[#1b4332]/25 dark:border-r-[#52b788]/30 shadow-[6px_0_12px_-2px_rgba(0,0,0,0.12)] dark:shadow-[6px_0_14px_-2px_rgba(0,0,0,0.45)]"
        : "border-r border-r-[var(--border-hairline)]",
    };
  }
  if (pinned === "right") {
    return {
      style: {
        position: "sticky",
        right: `${offset}px`,
        zIndex: isHeader ? 35 : 25,
      },
      className: isEdge
        ? "border-l-2 border-l-[#b45309]/30 dark:border-l-[#f59e0b]/35 shadow-[-6px_0_12px_-2px_rgba(0,0,0,0.12)] dark:shadow-[-6px_0_14px_-2px_rgba(0,0,0,0.45)]"
        : "border-l border-l-[var(--border-hairline)]",
    };
  }
  return {
    style: { zIndex: isHeader ? 15 : 1 },
    className: "",
  };
}

function DraggableHeader({
  header,
  pinned,
  stickyOffset,
  isEdge,
  onTogglePin,
  sortField,
  sortDir,
  onSortChange,
  registerHeaderRef,
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: header.id });
  const isSorted = sortField === header.id;
  const sticky = getStickyMeta(pinned, stickyOffset, isEdge, true);
  const canSort = onSortChange && header.id !== INSPECT_COL_ID;

  const setRefs = (el) => {
    setNodeRef(el);
    registerHeaderRef(header.id, el);
  };

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    ...sticky.style,
  };

  return (
    <th
      ref={setRefs}
      style={style}
      className={`px-4 py-3 text-left text-[10.5px] font-bold uppercase tracking-wider bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-b border-[var(--border-hairline)] whitespace-nowrap sticky top-0 ${sticky.className}`}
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

        {canSort ? (
          <button
            type="button"
            onClick={() => {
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
        ) : (
          <span>
            {flexRender(header.column.columnDef.header, header.getContext())}
          </span>
        )}

        <div className="ml-auto flex items-center gap-0.5 pl-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(header.id, pinned === "left" ? null : "left");
            }}
            className={`p-0.5 rounded transition ${
              pinned === "left"
                ? "text-[#1b4332] dark:text-[#52b788] bg-[#1b4332]/15"
                : "opacity-30 hover:opacity-90"
            }`}
            title={pinned === "left" ? "Unpin left" : "Pin left"}
          >
            <Pin className="w-3.5 h-3.5 -rotate-45" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(header.id, pinned === "right" ? null : "right");
            }}
            className={`p-0.5 rounded transition ${
              pinned === "right"
                ? "text-[#b45309] bg-[#b45309]/15"
                : "opacity-30 hover:opacity-90"
            }`}
            title={pinned === "right" ? "Unpin right" : "Pin right"}
          >
            <Pin className="w-3.5 h-3.5 rotate-45" />
          </button>
        </div>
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
  search = "",
  onSearchChange,
  searchPlaceholder = "Search records...",
  searchDebounceMs = 350,
  columnOrder = [],
  onColumnOrderChange,
  columnVisibility = {},
  onColumnVisibilityChange,
  pinnedColumns,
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
  const [colFilter, setColFilter] = useState("");
  const [localSearch, setLocalSearch] = useState(search);
  const [debouncedLocalSearch, setDebouncedLocalSearch] = useState(search);
  const [localPins, setLocalPins] = useState({});
  const [colWidths, setColWidths] = useState({});
  const [jumpPage, setJumpPage] = useState("");
  const headerRefs = useRef({});
  const pickerRef = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  // Sync external search prop if it changes outside
  useEffect(() => {
    setLocalSearch(search);
    setDebouncedLocalSearch(search);
  }, [search]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedLocalSearch(localSearch);
      if (onSearchChange && localSearch !== search) {
        onSearchChange(localSearch);
      }
    }, searchDebounceMs);
    return () => clearTimeout(timer);
  }, [localSearch, searchDebounceMs, onSearchChange, search]);

  // Close settings dropdown on outside click
  useEffect(() => {
    if (!pickerOpen) return;
    const handleClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [pickerOpen]);

  const registerHeaderRef = (id, el) => {
    if (el) headerRefs.current[id] = el;
    else delete headerRefs.current[id];
  };

  // Merge external meta.pinned / pinnedColumns with local state
  const getPinSide = (col) => {
    const id = col.accessorKey || col.id;
    if (Object.prototype.hasOwnProperty.call(localPins, id)) {
      return localPins[id];
    }
    if (
      pinnedColumns &&
      Object.prototype.hasOwnProperty.call(pinnedColumns, id)
    ) {
      return pinnedColumns[id];
    }
    return col.meta?.pinned || null;
  };

  const handlePin = (colId, side) => {
    setLocalPins((prev) => ({ ...prev, [colId]: side }));
    onTogglePin?.(colId, side);
  };

  // Include Actions column when onRowClick is provided
  const allColumns = useMemo(() => {
    if (!onRowClick) return columns;
    const inspectCol = {
      id: INSPECT_COL_ID,
      header: "Actions",
      meta: { pinned: "right" },
      cell: () => (
        <div className="text-right text-[var(--text-secondary)]">
          <Eye className="w-4 h-4 inline hover:text-[#1b4332] dark:hover:text-[#52b788]" />
        </div>
      ),
    };
    return [...columns, inspectCol];
  }, [columns, onRowClick]);

  const orderedColumns = useMemo(() => {
    const base =
      Array.isArray(columnOrder) && columnOrder.length > 0
        ? [
            ...columnOrder
              .map((k) => allColumns.find((c) => (c.accessorKey || c.id) === k))
              .filter(Boolean),
            ...allColumns.filter(
              (c) => !columnOrder.includes(c.accessorKey || c.id),
            ),
          ]
        : allColumns;

    const left = base.filter((c) => getPinSide(c) === "left");
    const middle = base.filter((c) => !getPinSide(c));
    const right = base.filter((c) => getPinSide(c) === "right");

    return [...left, ...middle, ...right];
  }, [allColumns, columnOrder, localPins, pinnedColumns]);

  // Fallback client-side filter when onSearchChange is not supplied by parent
  const safeData = useMemo(() => {
    const arr = Array.isArray(data) ? data : [];
    if (onSearchChange || !debouncedLocalSearch.trim()) return arr;
    const q = debouncedLocalSearch.trim().toLowerCase();
    return arr.filter((row) =>
      JSON.stringify(row || {})
        .toLowerCase()
        .includes(q),
    );
  }, [data, onSearchChange, debouncedLocalSearch]);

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

  const allLeafColumns = table.getAllLeafColumns();
  const visibleColumns = table.getVisibleLeafColumns();
  const filteredPickerColumns = useMemo(() => {
    const q = colFilter.trim().toLowerCase();
    if (!q) return allLeafColumns;
    return allLeafColumns.filter((col) => {
      const label =
        col.id === INSPECT_COL_ID
          ? "actions"
          : String(col.id || "").toLowerCase();
      return label.includes(q);
    });
  }, [allLeafColumns, colFilter]);

  const setAllVisibility = (show) => {
    const next = {};
    allLeafColumns.forEach((col) => {
      next[col.id] = show;
    });
    onColumnVisibilityChange?.(next);
  };

  // Measure rendered header widths so multi-pinned columns stack cleanly without overlap
  useEffect(() => {
    const measure = () => {
      const next = {};
      Object.entries(headerRefs.current).forEach(([id, el]) => {
        if (el) next[id] = el.getBoundingClientRect().width;
      });
      setColWidths((prev) => {
        const prevKeys = Object.keys(prev);
        const nextKeys = Object.keys(next);
        if (prevKeys.length !== nextKeys.length) return next;
        for (const k of nextKeys) {
          if (Math.abs((prev[k] || 0) - next[k]) > 0.5) return next;
        }
        return prev;
      });
    };

    const raf = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
    };
  }, [
    visibleColumns,
    safeData,
    loading,
    columnVisibility,
    localPins,
    pinnedColumns,
  ]);

  // Compute exact sticky offset and edge flag for each visible column
  const pinLayout = useMemo(() => {
    const leftCols = visibleColumns.filter(
      (c) => getPinSide(c.columnDef) === "left",
    );
    const rightCols = visibleColumns.filter(
      (c) => getPinSide(c.columnDef) === "right",
    );

    const offsets = {};
    const edges = {};

    let leftAcc = 0;
    leftCols.forEach((col, i) => {
      offsets[col.id] = leftAcc;
      leftAcc += colWidths[col.id] || 150;
      if (i === leftCols.length - 1) edges[col.id] = true;
    });

    let rightAcc = 0;
    for (let i = rightCols.length - 1; i >= 0; i -= 1) {
      const col = rightCols[i];
      offsets[col.id] = rightAcc;
      rightAcc += colWidths[col.id] || 120;
      if (i === 0) edges[col.id] = true;
    }

    return { offsets, edges };
  }, [visibleColumns, colWidths, localPins, pinnedColumns]);

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const ids = allLeafColumns.map((c) => c.id);
    const oldIdx = ids.indexOf(active.id);
    const newIdx = ids.indexOf(over.id);
    if (oldIdx !== -1 && newIdx !== -1) {
      onColumnOrderChange?.(arrayMove(ids, oldIdx, newIdx));
    }
  };

  const colSpanCount = orderedColumns.length || 1;
  const totalPages = Math.max(
    1,
    Math.ceil((total || safeData.length) / (limit || 10)),
  );

  const paginationItems = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const items = [1];
    const left = Math.max(2, page - 1);
    const right = Math.min(totalPages - 1, page + 1);

    if (left > 2) items.push("dots-left");
    for (let i = left; i <= right; i += 1) items.push(i);
    if (right < totalPages - 1) items.push("dots-right");

    items.push(totalPages);
    return items;
  }, [page, totalPages]);

  const handleJumpSubmit = (e) => {
    e.preventDefault();
    const num = Number(jumpPage);
    if (!Number.isNaN(num) && num >= 1 && num <= totalPages) {
      onPageChange?.(Math.floor(num));
      setJumpPage("");
    }
  };

  return (
    <div className="apex-card overflow-hidden flex flex-col">
      {/* Toolbar: Left Debounced Search | Right Actions + Column Settings */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 border-b border-[var(--border-hairline)] shrink-0">
        {/* Left: Debounced Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-9 pr-8 py-1.5 rounded-xl text-xs bg-[var(--bg-subtle)]/70 border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[#1b4332] dark:focus:border-[#52b788] transition"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch("");
                setDebouncedLocalSearch("");
                onSearchChange?.("");
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right: Refresh, Import/Export, Column Settings Icon */}
        <div className="flex items-center gap-2 ml-auto">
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

          {/* Column Settings Dropdown */}
          <div className="relative" ref={pickerRef}>
            <button
              type="button"
              onClick={() => setPickerOpen((o) => !o)}
              className={`btn-ghost p-2 rounded-xl transition ${
                pickerOpen
                  ? "border-[#1b4332] text-[#1b4332] dark:border-[#52b788] dark:text-[#52b788] bg-[#eef6f2] dark:bg-[#1b4332]/25"
                  : ""
              }`}
              title="Column settings (show / hide)"
              aria-label="Column settings"
            >
              <Settings className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {pickerOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 top-10 z-50 w-64 apex-card p-2.5 shadow-2xl space-y-2"
                >
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Columns
                    </span>
                    <span className="text-[10.5px] font-semibold text-[#1b4332] dark:text-[#52b788] tabular-nums">
                      {visibleColumns.length}/{allLeafColumns.length}
                    </span>
                  </div>

                  {/* Quick filter inside column picker */}
                  <div className="relative">
                    <Search className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" />
                    <input
                      type="text"
                      value={colFilter}
                      onChange={(e) => setColFilter(e.target.value)}
                      placeholder="Filter columns..."
                      className="w-full pl-7 pr-2.5 py-1.5 rounded-lg text-[11px] bg-[var(--bg-subtle)]/70 border border-[var(--border-hairline)] focus:outline-none focus:border-[#1b4332] dark:focus:border-[#52b788]"
                    />
                  </div>

                  {/* Show / Hide All */}
                  <div className="flex items-center gap-1.5 px-0.5">
                    <button
                      type="button"
                      onClick={() => setAllVisibility(true)}
                      className="flex-1 py-1 rounded-lg text-[11px] font-semibold bg-[var(--bg-subtle)] hover:bg-[#eef6f2] hover:text-[#1b4332] dark:hover:bg-[#1b4332]/30 dark:hover:text-[#74c69d] transition"
                    >
                      Show all
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllVisibility(false)}
                      className="flex-1 py-1 rounded-lg text-[11px] font-semibold bg-[var(--bg-subtle)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 transition"
                    >
                      Hide all
                    </button>
                  </div>

                  <div className="max-h-56 overflow-y-auto space-y-0.5 pr-0.5">
                    {filteredPickerColumns.map((col) => {
                      const visible = col.getIsVisible();
                      const label =
                        col.id === INSPECT_COL_ID ? "Actions" : col.id;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={col.getToggleVisibilityHandler()}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition ${
                            visible
                              ? "bg-[#eef6f2]/60 dark:bg-[#1b4332]/20 text-[var(--text-primary)]"
                              : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                          }`}
                        >
                          <span className="capitalize truncate pr-2">
                            {label}
                          </span>
                          <span
                            className={`w-4 h-4 rounded-md border grid place-items-center shrink-0 transition ${
                              visible
                                ? "bg-[#1b4332] border-[#1b4332] text-white"
                                : "border-[var(--border-hairline)]"
                            }`}
                          >
                            {visible && <Check className="w-3 h-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Fixed-height Body Container (10 rows visible, internal scroll if limit > 10) */}
      <div className="overflow-x-auto overflow-y-auto h-[480px]">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <table className="w-full border-separate border-spacing-0 tabular-nums">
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
                        pinned={getPinSide(h.column.columnDef)}
                        stickyOffset={pinLayout.offsets[h.id] || 0}
                        isEdge={!!pinLayout.edges[h.id]}
                        onTogglePin={handlePin}
                        sortField={sortField}
                        sortDir={sortDir}
                        onSortChange={onSortChange}
                        registerHeaderRef={registerHeaderRef}
                      />
                    ))}
                  </tr>
                </SortableContext>
              ))}
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="h-[44px]">
                    <td
                      colSpan={colSpanCount}
                      className="px-4 py-2 border-b border-[var(--border-hairline)]"
                    >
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
                    className={`group h-[44px] transition ${
                      idx % 2 === 1 ? "bg-[var(--bg-subtle)]/25" : ""
                    } hover:bg-[#1b4332]/[0.05] dark:hover:bg-[#52b788]/[0.08] ${
                      onRowClick ? "cursor-pointer" : ""
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const colId = cell.column.id;
                      const pinned = getPinSide(cell.column.columnDef);
                      const sticky = getStickyMeta(
                        pinned,
                        pinLayout.offsets[colId] || 0,
                        !!pinLayout.edges[colId],
                        false,
                      );
                      return (
                        <td
                          key={cell.id}
                          style={sticky.style}
                          className={`px-4 py-2.5 text-sm whitespace-nowrap border-b border-[var(--border-hairline)] overflow-hidden ${
                            pinned
                              ? "bg-[var(--bg-surface)] group-hover:bg-[#eef6f2] dark:group-hover:bg-[#1b4332]/25 " +
                                sticky.className
                              : ""
                          }`}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </DndContext>
      </div>

      {/* Enhanced Pagination Footer */}
      {onPageChange && (
        <div className="px-4 py-3 border-t border-[var(--border-hairline)] bg-[var(--bg-sidebar)]/90 backdrop-blur-sm flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums shrink-0">
          {/* Left: Record range + Rows per page segmented control */}
          <div className="flex flex-wrap items-center gap-3 text-[var(--text-secondary)]">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1b4332] dark:bg-[#52b788]" />
              <span>
                Showing{" "}
                <strong className="text-[var(--text-primary)]">
                  {total === 0 ? 0 : (page - 1) * limit + 1}–
                  {Math.min(page * limit, total)}
                </strong>{" "}
                of{" "}
                <strong className="text-[var(--text-primary)]">{total}</strong>
              </span>
            </div>

            {onLimitChange && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium opacity-75">Rows</span>
                <div className="inline-flex items-center gap-0.5 bg-[var(--bg-subtle)] p-0.5 rounded-xl border border-[var(--border-hairline)]">
                  {[10, 25, 50].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onLimitChange(sz)}
                      className="relative px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors"
                    >
                      {limit === sz && (
                        <motion.span
                          layoutId="activeLimitPill"
                          transition={{
                            type: "spring",
                            stiffness: 500,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-lg bg-[#1b4332] shadow-sm"
                        />
                      )}
                      <span
                        className={`relative z-10 ${
                          limit === sz
                            ? "text-white"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {sz}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Page numbers with ellipsis + Jump to page */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xs">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onPageChange(1)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:pointer-events-none transition"
                title="First page"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onPageChange(Math.max(1, page - 1))}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:pointer-events-none transition"
                title="Previous page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-0.5 px-1">
                {paginationItems.map((item) =>
                  typeof item === "string" ? (
                    <span
                      key={item}
                      className="w-7 text-center text-[var(--text-secondary)]/60 select-none font-bold"
                    >
                      ···
                    </span>
                  ) : (
                    <motion.button
                      key={item}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => onPageChange(item)}
                      className="relative min-w-7 h-7 px-1.5 rounded-lg text-[11.5px] font-semibold transition flex items-center justify-center"
                    >
                      {page === item && (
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
                          page === item
                            ? "text-white"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {item}
                      </span>
                    </motion.button>
                  ),
                )}
              </div>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:pointer-events-none transition"
                title="Next page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onPageChange(totalPages)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:pointer-events-none transition"
                title="Last page"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Go to page input */}
            <form
              onSubmit={handleJumpSubmit}
              className="hidden sm:flex items-center gap-1.5"
            >
              <span className="text-[11px] text-[var(--text-secondary)]">
                Go
              </span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={jumpPage}
                onChange={(e) => setJumpPage(e.target.value)}
                placeholder={`${page}/${totalPages}`}
                className="w-14 px-2 py-1 rounded-lg text-[11px] text-center font-semibold bg-[var(--bg-surface)] border border-[var(--border-hairline)] focus:outline-none focus:border-[#1b4332] dark:focus:border-[#52b788] transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                title="Type page number and press Enter"
              />
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
