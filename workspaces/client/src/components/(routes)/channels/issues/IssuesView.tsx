"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  ListTodo,
  Trash2,
  Pencil,
  CornerDownRight,
  ChevronDown,
  ChevronRight,
  Search,
  X,
  Check,
  Circle as CircleIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  useIssues,
  filterIssues,
  Issue,
  IssueView,
} from "@/hooks/useIssues";
import { useTranslation } from "@/hooks/useTranslation";
import { IssueDialog } from "./IssueDialog";
import { IssueDetail } from "./IssueDetail";
import {
  STATUS_META,
  statusMeta,
  PRIORITY_META,
  SIZE_OPTIONS,
  SIZE_COLOR,
} from "./issueMeta";

/** A tiny colored dot. */
function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return (
    <span
      className="inline-block shrink-0 rounded-full"
      style={{ width: size, height: size, backgroundColor: color }}
    />
  );
}

/** A colored S/M/L size badge. */
function SizeBadge({ size }: { size: string }) {
  const color = SIZE_COLOR[size] || "#6b7280";
  return (
    <span
      className="inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-semibold leading-none"
      style={{ backgroundColor: `${color}22`, color }}
    >
      {size}
    </span>
  );
}

/** Formats a date-only value (YYYY-MM-DD) as dd-mm-yy, timezone-safe. */
function formatDMY(value?: string | null): string {
  if (!value) return "";
  const [y, m, d] = value.slice(0, 10).split("-");
  if (!y || !m || !d) return value;
  return `${d}-${m}-${y.slice(2)}`;
}

export function IssuesView() {
  const translation = useTranslation();
  const {
    issues,
    labels,
    views,
    members,
    isLoading,
    canManageIssues,
    canEdit,
    createIssue,
    updateIssue,
    deleteIssue,
    assignUser,
    unassignUser,
    addLabel,
    removeLabel,
    createView,
    updateView,
    deleteView,
  } = useIssues();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Issue | null>(null);
  const [parentForNew, setParentForNew] = useState<number | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);

  const [activeViewId, setActiveViewId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const activeView: IssueView | null =
    views.find((v) => v.id === activeViewId) || views[0] || null;
  const groupBy = activeView?.group_by || "priority";

  // Combined query = the view's saved filter + the ad-hoc search box.
  const query = `${activeView?.filter || ""} ${search}`.trim();

  const detailIssue = detailId
    ? issues.find((i) => i.id === detailId) || null
    : null;

  const openCreate = (parentId: number | null = null) => {
    setEditing(null);
    setParentForNew(parentId);
    setDialogOpen(true);
  };
  const openEdit = (issue: Issue) => {
    setEditing(issue);
    setParentForNew(null);
    setDialogOpen(true);
  };

  const statusLabel = (s: string) => translation(statusMeta(s).labelKey);

  // Filter first, then order sub-issues under their parents.
  const filtered = useMemo(
    () => filterIssues(issues, query),
    [issues, query],
  );

  const childrenOf = (id: number) =>
    filtered.filter((i) => i.parent_id === id);
  const orderWithChildren = (list: Issue[]) => {
    const out: { issue: Issue; depth: number }[] = [];
    list
      .filter((i) => !i.parent_id)
      .forEach((r) => {
        out.push({ issue: r, depth: 0 });
        childrenOf(r.id).forEach((c) => out.push({ issue: c, depth: 1 }));
      });
    return out;
  };

  // Build the collapsible groups for the current group_by.
  const groups = useMemo(() => {
    if (groupBy === "status") {
      return STATUS_META.map((m) => ({
        key: m.key,
        title: translation(m.labelKey),
        dot: <m.icon size={15} style={{ color: m.color }} />,
        rows: orderWithChildren(
          filtered.filter((i) => (i.status || "todo") === m.key),
        ),
      })).filter((g) => g.rows.length > 0);
    }
    if (groupBy === "none") {
      return [
        {
          key: "all",
          title: translation("Issues"),
          dot: null,
          rows: orderWithChildren(filtered),
        },
      ];
    }
    // Default: group by priority (P0..P3, then "No priority").
    const byPriority = PRIORITY_META.map((m) => ({
      key: m.key,
      title: m.key,
      dot: <Dot color={m.color} />,
      rows: orderWithChildren(
        filtered.filter((i) => i.priority === m.key),
      ),
    }));
    const noPri = {
      key: "none",
      title: translation("No priority"),
      dot: <CircleIcon size={14} className="text-muted-foreground" />,
      rows: orderWithChildren(
        filtered.filter((i) => !i.priority || i.priority === "none"),
      ),
    };
    return [...byPriority, noPri].filter((g) => g.rows.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, groupBy, translation]);

  // ---- Inline cell editors -------------------------------------------------

  const StatusCell = ({ issue }: { issue: Issue }) => {
    const m = statusMeta(issue.status);
    if (!canEdit(issue))
      return (
        <span className="flex items-center gap-1.5 text-sm">
          <m.icon size={14} style={{ color: m.color }} />
          {statusLabel(issue.status)}
        </span>
      );
    return (
      <DropdownMenu>
        <DropdownMenuTrigger className="-ml-1.5 flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-sm hover:bg-muted">
          <m.icon size={14} style={{ color: m.color }} />
          <span className="truncate">{statusLabel(issue.status)}</span>
          <ChevronDown size={13} className="ml-auto text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {STATUS_META.map((s) => (
            <DropdownMenuItem
              key={s.key}
              onClick={() => updateIssue(issue.id, { status: s.key })}
            >
              <s.icon size={14} style={{ color: s.color }} className="mr-2" />
              {translation(s.labelKey)}
              {issue.status === s.key && (
                <Check size={13} className="ml-auto" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const SizeCell = ({ issue }: { issue: Issue }) => {
    const shown = issue.size ? (
      <SizeBadge size={issue.size} />
    ) : (
      <span className="text-sm text-muted-foreground">—</span>
    );
    if (!canEdit(issue)) return shown;
    return (
      <DropdownMenu>
        <DropdownMenuTrigger className="-ml-1.5 flex w-full items-center gap-1 rounded px-1.5 py-1 text-left text-sm hover:bg-muted">
          {shown}
          <ChevronDown size={13} className="ml-auto text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onClick={() => updateIssue(issue.id, { size: "" })}>
            {translation("None")}
          </DropdownMenuItem>
          {SIZE_OPTIONS.map((s) => (
            <DropdownMenuItem
              key={s}
              onClick={() => updateIssue(issue.id, { size: s })}
            >
              <span className="mr-2">
                <SizeBadge size={s} />
              </span>
              {issue.size === s && <Check size={13} className="ml-auto" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const AssigneeCell = ({ issue }: { issue: Issue }) => {
    const avatars = (
      <div className="flex -space-x-1.5">
        {issue.assignees.slice(0, 3).map((a) => (
          <Avatar
            key={a.id}
            className="size-6 border-2 border-background"
            title={a.username}
          >
            <AvatarImage src={a.photo_url} alt={a.username} />
            <AvatarFallback className="text-[10px]">
              {a.username?.charAt(0)}
            </AvatarFallback>
          </Avatar>
        ))}
        {issue.assignees.length === 0 && (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </div>
    );
    if (!canEdit(issue)) return avatars;
    return (
      <Popover>
        <PopoverTrigger className="-ml-1 flex items-center gap-1 rounded px-1 py-0.5 hover:bg-muted">
          {avatars}
          <ChevronDown size={13} className="text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-56 p-1">
          <div className="max-h-64 overflow-auto">
            {members.map((m) => {
              const on = issue.assignees.some((a) => a.id === m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    on
                      ? unassignUser(issue.id, m.id)
                      : assignUser(issue.id, m.id)
                  }
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-muted"
                >
                  <Avatar className="size-5">
                    <AvatarImage src={m.photo_url} alt={m.username} />
                    <AvatarFallback className="text-[9px]">
                      {m.username?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate">{m.username}</span>
                  {on && <Check size={13} className="ml-auto" />}
                </button>
              );
            })}
            {members.length === 0 && (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">
                {translation("No members")}
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>
    );
  };

  const LabelCell = ({ issue }: { issue: Issue }) => {
    const extra = issue.labels.length - 2;
    const chips = (
      <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-hidden">
        {issue.labels.slice(0, 2).map((l) => (
          <span
            key={l.id}
            className="shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium leading-none"
            style={{
              borderColor: `${l.color}66`,
              backgroundColor: `${l.color}1a`,
              color: l.color,
            }}
          >
            {l.name}
          </span>
        ))}
        {extra > 0 && (
          <span className="shrink-0 text-xs text-muted-foreground">
            +{extra}
          </span>
        )}
        {issue.labels.length === 0 && (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </div>
    );
    if (!canEdit(issue)) return chips;
    return (
      <Popover>
        <PopoverTrigger className="-ml-1 flex w-full items-center gap-1 rounded px-1 py-0.5 hover:bg-muted">
          {chips}
          <ChevronDown
            size={13}
            className="shrink-0 text-muted-foreground"
          />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-56 p-1">
          <div className="max-h-64 overflow-auto">
            {labels.map((l) => {
              const on = issue.labels.some((x) => x.id === l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() =>
                    on
                      ? removeLabel(issue.id, l.id)
                      : addLabel(issue.id, l.id)
                  }
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-muted"
                >
                  <Dot color={l.color} />
                  <span className="truncate">{l.name}</span>
                  {on && <Check size={13} className="ml-auto" />}
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
    );
  };

  // Sprint: a short free-text field, editable inline via a small popover input.
  const SprintCell = ({ issue }: { issue: Issue }) => {
    const [val, setVal] = useState(issue.sprint || "");
    const shown = issue.sprint ? (
      <span className="truncate text-sm">{issue.sprint}</span>
    ) : (
      <span className="text-sm text-muted-foreground">—</span>
    );
    if (!canEdit(issue))
      return <div className="truncate">{shown}</div>;
    return (
      <Popover>
        <PopoverTrigger className="-ml-1 flex w-full items-center gap-1 rounded px-1 py-0.5 hover:bg-muted">
          <span className="min-w-0 flex-1 truncate text-left">{shown}</span>
          <ChevronDown size={13} className="shrink-0 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-48 p-2">
          <Input
            value={val}
            autoFocus
            placeholder={translation("Sprint")}
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter")
                updateIssue(issue.id, { sprint: val.trim() });
            }}
            onBlur={() => {
              if ((issue.sprint || "") !== val.trim())
                updateIssue(issue.id, { sprint: val.trim() });
            }}
            className="h-8 text-sm"
          />
        </PopoverContent>
      </Popover>
    );
  };

  // Deadline: a date, editable inline via a native date input in a popover.
  const DeadlineCell = ({ issue }: { issue: Issue }) => {
    const shown = issue.deadline ? (
      <span className="text-sm text-destructive">
        {formatDMY(issue.deadline)}
      </span>
    ) : (
      <span className="text-sm text-muted-foreground">—</span>
    );
    if (!canEdit(issue)) return shown;
    return (
      <Popover>
        <PopoverTrigger className="-ml-1 flex w-full items-center gap-1 rounded px-1 py-0.5 hover:bg-muted">
          <span className="min-w-0 flex-1 truncate text-left">{shown}</span>
          <ChevronDown size={13} className="shrink-0 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          <Input
            type="date"
            value={issue.deadline || ""}
            onChange={(e) =>
              updateIssue(issue.id, { deadline: e.target.value })
            }
            className="h-8 text-sm"
          />
          {issue.deadline && (
            <button
              type="button"
              onClick={() => updateIssue(issue.id, { deadline: "" })}
              className="mt-1 w-full rounded px-2 py-1 text-left text-xs text-muted-foreground hover:bg-muted"
            >
              {translation("Clear")}
            </button>
          )}
        </PopoverContent>
      </Popover>
    );
  };

  // ---- View management -----------------------------------------------------

  const addView = async () => {
    const name = window.prompt(translation("View name"));
    if (!name) return;
    await createView({ name, filter: search, group_by: groupBy });
  };
  const renameView = async (v: IssueView) => {
    const name = window.prompt(translation("View name"), v.name);
    if (!name) return;
    await updateView(v.id, { name });
  };

  // Issue detail view (click a title → GitHub-style detail panel).
  if (detailIssue) {
    return (
      <IssueDetail
        issue={detailIssue}
        allIssues={issues}
        labels={labels}
        members={members}
        canEdit={canEdit}
        onClose={() => setDetailId(null)}
        onEdit={(i) => {
          setDetailId(null);
          openEdit(i);
        }}
        onOpenIssue={(i) => setDetailId(i.id)}
        onAddSubIssue={(pid) => openCreate(pid)}
        onDelete={(id) => {
          deleteIssue(id);
          setDetailId(null);
        }}
        updateIssue={updateIssue}
        assignUser={assignUser}
        unassignUser={unassignUser}
        addLabel={addLabel}
        removeLabel={removeLabel}
      />
    );
  }

  const totalShown = groups.reduce((n, g) => n + g.rows.length, 0);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 border-b px-6 py-3">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <ListTodo size={18} />
        </span>
        <h1 className="text-lg font-bold">{translation("Issues")}</h1>
        <Button className="ml-auto h-8 gap-2" onClick={() => openCreate(null)}>
          <Plus size={16} />
          {translation("New issue")}
        </Button>
      </div>

      {/* View tabs (GitHub Projects style) */}
      <div className="flex items-center gap-1 border-b px-4">
        {views.map((v) => {
          const active = activeView?.id === v.id;
          return (
            <div key={v.id} className="group relative flex items-center">
              <button
                type="button"
                onClick={() => {
                  setActiveViewId(v.id);
                  setSearch("");
                }}
                className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm ${
                  active
                    ? "border-primary font-semibold"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {v.name}
              </button>
              {active && canManageIssues && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="rounded p-0.5 text-muted-foreground hover:bg-muted"
                    >
                      <ChevronDown size={13} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onClick={() => renameView(v)}>
                      <Pencil size={13} className="mr-2" />
                      {translation("Rename")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <p className="px-2 py-1 text-xs text-muted-foreground">
                      {translation("Group by")}
                    </p>
                    {[
                      { k: "priority", label: translation("Priority") },
                      { k: "status", label: translation("Status") },
                      { k: "none", label: translation("None") },
                    ].map((g) => (
                      <DropdownMenuItem
                        key={g.k}
                        onClick={() => updateView(v.id, { group_by: g.k })}
                      >
                        {g.label}
                        {groupBy === g.k && (
                          <Check size={13} className="ml-auto" />
                        )}
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={() => {
                        if (views.length <= 1) return;
                        deleteView(v.id);
                        setActiveViewId(null);
                      }}
                      disabled={views.length <= 1}
                    >
                      <Trash2 size={13} className="mr-2" />
                      {translation("Delete view")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          );
        })}
        {canManageIssues && (
          <button
            type="button"
            onClick={addView}
            className="ml-1 flex items-center gap-1 px-2 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <Plus size={14} />
            {translation("New view")}
          </button>
        )}
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 border-b px-4 py-2">
        <div className="relative flex-1">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={translation(
              "Filter e.g. status:done priority:P1 label:bug",
            )}
            className="h-8 pl-8 font-mono text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">
          {totalShown}
        </span>
      </div>

      {/* Column header */}
      <div className="flex items-center gap-4 whitespace-nowrap border-b bg-muted/30 px-6 py-2.5 text-sm font-semibold text-muted-foreground">
        <span className="w-8 shrink-0 text-start">#</span>
        {/* Title grows to fill the row so columns span the full width */}
        <span className="min-w-0 flex-1 text-start">{translation("Title")}</span>
        <span className="hidden w-32 shrink-0 md:block">
          {translation("Assignees")}
        </span>
        <span className="hidden w-28 shrink-0 sm:block">
          {translation("Status")}
        </span>
        <span className="hidden w-24 shrink-0 lg:block">
          {translation("Labels")}
        </span>
        <span className="hidden w-12 shrink-0 sm:block">
          {translation("Size")}
        </span>
        <span className="hidden w-24 shrink-0 lg:block">
          {translation("Start")}
        </span>
        <span className="hidden w-24 shrink-0 lg:block">
          {translation("End")}
        </span>
        <span className="hidden w-24 shrink-0 xl:block">
          {translation("Deadline")}
        </span>
        <span className="hidden w-24 shrink-0 xl:block">
          {translation("Sprint")}
        </span>
      </div>

      {/* Rows */}
      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <p className="py-10 text-center text-muted-foreground">
            {translation("Loading...")}
          </p>
        ) : totalShown === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            {translation("No issues yet.")}
          </p>
        ) : (
          groups.map((group) => {
            const isCollapsed = !!collapsed[group.key];
            return (
              <div key={group.key}>
                {/* Group header */}
                <button
                  type="button"
                  onClick={() =>
                    setCollapsed((c) => ({ ...c, [group.key]: !c[group.key] }))
                  }
                  className="flex w-full items-center gap-2 bg-muted/40 px-6 py-2 text-left hover:bg-muted/60"
                >
                  {isCollapsed ? (
                    <ChevronRight size={15} className="text-muted-foreground" />
                  ) : (
                    <ChevronDown size={15} className="text-muted-foreground" />
                  )}
                  {group.dot}
                  <span className="text-sm font-semibold">{group.title}</span>
                  <span className="rounded-full bg-muted px-1.5 text-xs text-muted-foreground">
                    {group.rows.length}
                  </span>
                </button>

                {!isCollapsed &&
                  group.rows.map(({ issue, depth }) => {
                    const m = statusMeta(issue.status);
                    return (
                      <div
                        key={issue.id}
                        onClick={() => setDetailId(issue.id)}
                        className="group flex cursor-pointer items-center gap-4 border-b px-6 py-2 hover:bg-muted/40"
                      >
                        <span className="w-8 shrink-0 text-start text-sm text-muted-foreground">
                          {issue.id}
                        </span>

                        {/* Title (with status icon + sub-issue indent) */}
                        <div
                          className="flex min-w-0 flex-1 items-start gap-2"
                          style={{ paddingLeft: depth * 20 }}
                        >
                          {depth > 0 && (
                            <CornerDownRight
                              size={14}
                              className="mt-0.5 shrink-0 text-muted-foreground"
                            />
                          )}
                          <m.icon
                            size={16}
                            className="mt-0.5 shrink-0"
                            style={{ color: m.color }}
                          />
                          <span className="break-words text-left text-[15px] font-medium group-hover:text-primary group-hover:underline">
                            {issue.title}
                          </span>
                        </div>

                        {/* Assignees */}
                        <div
                          className="hidden w-32 shrink-0 md:block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <AssigneeCell issue={issue} />
                        </div>

                        {/* Status */}
                        <div
                          className="hidden w-28 shrink-0 sm:block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <StatusCell issue={issue} />
                        </div>

                        {/* Labels */}
                        <div
                          className="hidden w-24 shrink-0 overflow-hidden lg:block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <LabelCell issue={issue} />
                        </div>

                        {/* Size */}
                        <div
                          className="hidden w-12 shrink-0 sm:block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <SizeCell issue={issue} />
                        </div>

                        {/* Start date */}
                        <span className="hidden w-24 shrink-0 text-sm text-muted-foreground lg:block">
                          {issue.start_date ? formatDMY(issue.start_date) : "—"}
                        </span>

                        {/* End date */}
                        <span className="hidden w-24 shrink-0 text-sm text-muted-foreground lg:block">
                          {issue.end_date ? formatDMY(issue.end_date) : "—"}
                        </span>

                        {/* Deadline */}
                        <div
                          className="hidden w-24 shrink-0 xl:block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <DeadlineCell issue={issue} />
                        </div>

                        {/* Sprint */}
                        <div
                          className="hidden w-24 shrink-0 overflow-hidden xl:block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <SprintCell issue={issue} />
                        </div>
                      </div>
                    );
                  })}
              </div>
            );
          })
        )}
      </div>

      <IssueDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        editing={editing}
        parentId={parentForNew}
        labels={labels}
        members={members}
        createIssue={createIssue}
        updateIssue={updateIssue}
        assignUser={assignUser}
        unassignUser={unassignUser}
        addLabel={addLabel}
        removeLabel={removeLabel}
      />
    </div>
  );
}
