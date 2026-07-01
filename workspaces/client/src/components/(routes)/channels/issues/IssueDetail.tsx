"use client";

import {
  X,
  Plus,
  Trash2,
  ExternalLink,
  CornerDownRight,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/hooks/useTranslation";
import { useFormattedDate } from "@/lib/translation";
import { Issue, IssueAssignee, IssueLabel } from "@/hooks/useIssues";
import { PRIORITY_OPTIONS } from "./IssueDialog";

interface Props {
  issue: Issue;
  allIssues: Issue[];
  labels: IssueLabel[];
  members: IssueAssignee[];
  canEdit: (i: Issue) => boolean;
  onClose: () => void;
  onEdit: (i: Issue) => void;
  onOpenIssue: (i: Issue) => void;
  onAddSubIssue: (parentId: number) => void;
  onDelete: (id: number) => void;
  updateIssue: (id: number, patch: any) => Promise<any>;
  assignUser: (issueId: number, userId: string) => Promise<any>;
  unassignUser: (issueId: number, userId: string) => Promise<any>;
  addLabel: (issueId: number, labelId: number) => Promise<any>;
  removeLabel: (issueId: number, labelId: number) => Promise<any>;
}

const STATUSES = ["todo", "in_progress", "test", "review", "done"];

export function IssueDetail({
  issue,
  allIssues,
  labels,
  members,
  canEdit,
  onClose,
  onEdit,
  onOpenIssue,
  onAddSubIssue,
  onDelete,
  updateIssue,
  assignUser,
  unassignUser,
  addLabel,
  removeLabel,
}: Props) {
  const translation = useTranslation();
  const formattedDate = useFormattedDate();
  const editable = canEdit(issue);
  const assignedIds = new Set(issue.assignees.map((a) => a.id));
  const labelIds = new Set(issue.labels.map((l) => l.id));
  const subIssues = allIssues.filter((i) => i.parent_id === issue.id);

  const statusLabel = (s: string) =>
    translation(
      s === "in_progress"
        ? "In progress"
        : s === "test"
          ? "Test"
          : s === "review"
            ? "In review"
            : s === "done"
              ? "Done"
              : "To do",
    );

  // A read-only side field row.
  const Field = ({
    label,
    children,
  }: {
    label: string;
    children: React.ReactNode;
  }) => (
    <div className="grid grid-cols-[90px_1fr] items-center gap-2 py-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="text-sm">{children}</div>
    </div>
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-background">
      {/* header */}
      <div className="flex items-start gap-3 border-b px-6 py-4">
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-2xl font-bold">
            {issue.title}{" "}
            <span className="font-normal text-muted-foreground">
              #{issue.id}
            </span>
          </h1>
          <div className="mt-2 flex items-center gap-2">
            <Badge className="border-0 bg-primary/15 text-primary">
              {statusLabel(issue.status)}
            </Badge>
            {issue.parent_id && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <CornerDownRight size={12} /> {translation("Sub-issue")}
              </span>
            )}
          </div>
        </div>
        {editable && (
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => onEdit(issue)}
          >
            <Pencil size={14} />
            {translation("Edit")}
          </Button>
        )}
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X size={18} />
        </Button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* main column */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
              {translation("Description")}
            </h3>
            <p className="whitespace-pre-wrap break-words text-sm">
              {issue.description || translation("No description.")}
            </p>
          </div>

          {issue.links.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
                {translation("Links")}
              </h3>
              <ul className="space-y-1">
                {issue.links.map((l, i) => (
                  <li key={i}>
                    <a
                      href={l}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-sm text-primary hover:underline"
                    >
                      <ExternalLink size={13} className="shrink-0" />
                      <span className="truncate">{l}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-muted-foreground">
                {translation("Sub-issues")} ({subIssues.length})
              </h3>
              {editable && !issue.parent_id && (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => onAddSubIssue(issue.id)}
                >
                  <Plus size={14} />
                  {translation("Create sub-issue")}
                </Button>
              )}
            </div>
            {subIssues.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {translation("No sub-issues.")}
              </p>
            ) : (
              <ul className="divide-y rounded-lg border">
                {subIssues.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => onOpenIssue(s)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-secondary"
                    >
                      <Badge
                        className={`border-0 ${s.status === "done" ? "bg-primary/15 text-primary" : "bg-secondary"}`}
                      >
                        {statusLabel(s.status)}
                      </Badge>
                      <span className="truncate">{s.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* right side panel */}
        <aside className="w-80 shrink-0 space-y-4 overflow-y-auto border-l p-5">
          {/* Assignees */}
          <div>
            <h3 className="mb-1.5 text-sm font-semibold">
              {translation("Assignees")}
            </h3>
            {editable ? (
              <div className="flex flex-wrap gap-1.5">
                {members.map((m) => {
                  const on = assignedIds.has(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        on
                          ? unassignUser(issue.id, m.id)
                          : assignUser(issue.id, m.id)
                      }
                      className={`flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs transition-colors ${
                        on
                          ? "border-primary bg-primary/10"
                          : "border-border opacity-60 hover:opacity-100"
                      }`}
                    >
                      <Avatar className="size-4">
                        <AvatarImage src={m.photo_url} alt={m.username} />
                        <AvatarFallback className="text-[8px]">
                          {m.username?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      {m.username}
                    </button>
                  );
                })}
              </div>
            ) : issue.assignees.length ? (
              <div className="flex flex-wrap gap-1.5">
                {issue.assignees.map((a) => (
                  <span key={a.id} className="text-sm">
                    {a.username}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {translation("No one")}
              </p>
            )}
          </div>

          {/* Labels */}
          <div className="border-t pt-3">
            <h3 className="mb-1.5 text-sm font-semibold">
              {translation("Labels")}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {labels.map((l) => {
                const on = labelIds.has(l.id);
                if (!editable && !on) return null;
                return (
                  <button
                    key={l.id}
                    type="button"
                    disabled={!editable}
                    onClick={() =>
                      on
                        ? removeLabel(issue.id, l.id)
                        : addLabel(issue.id, l.id)
                    }
                  >
                    <Badge
                      variant="outline"
                      style={{
                        borderColor: l.color,
                        color: l.color,
                        opacity: on ? 1 : 0.4,
                      }}
                    >
                      {l.name}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fields */}
          <div className="border-t pt-3">
            <h3 className="mb-1 text-sm font-semibold">
              {translation("Fields")}
            </h3>

            <Field label={translation("Status")}>
              {editable ? (
                <Select
                  value={issue.status}
                  onValueChange={(v) => updateIssue(issue.id, { status: v })}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {statusLabel(s)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                statusLabel(issue.status)
              )}
            </Field>

            <Field label={translation("Priority")}>
              {editable ? (
                <Select
                  value={issue.priority || "none"}
                  onValueChange={(v) => updateIssue(issue.id, { priority: v })}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{translation("None")}</SelectItem>
                    {PRIORITY_OPTIONS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        <span className="flex items-center gap-2">
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                          {p.value}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : issue.priority && issue.priority !== "none" ? (
                <span className="flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{
                      backgroundColor:
                        PRIORITY_OPTIONS.find((p) => p.value === issue.priority)
                          ?.color,
                    }}
                  />
                  {issue.priority}
                </span>
              ) : (
                "—"
              )}
            </Field>

            <Field label={translation("Size")}>
              {editable ? (
                <Select
                  value={issue.size || "none"}
                  onValueChange={(v) =>
                    updateIssue(issue.id, { size: v === "none" ? "" : v })
                  }
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    <SelectItem value="S">S</SelectItem>
                    <SelectItem value="M">M</SelectItem>
                    <SelectItem value="L">L</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                issue.size || "—"
              )}
            </Field>

            <Field label={translation("Start date")}>
              {editable ? (
                <Input
                  type="date"
                  className="h-8"
                  value={issue.start_date ?? ""}
                  onChange={(e) =>
                    updateIssue(issue.id, { start_date: e.target.value })
                  }
                />
              ) : issue.start_date ? (
                formattedDate(issue.start_date as unknown as Date)
              ) : (
                "—"
              )}
            </Field>

            <Field label={translation("End Date")}>
              {editable ? (
                <Input
                  type="date"
                  className="h-8"
                  value={issue.end_date ?? ""}
                  onChange={(e) =>
                    updateIssue(issue.id, { end_date: e.target.value })
                  }
                />
              ) : issue.end_date ? (
                formattedDate(issue.end_date as unknown as Date)
              ) : (
                "—"
              )}
            </Field>

            <Field label={translation("Deadline")}>
              {editable ? (
                <Input
                  type="date"
                  className="h-8"
                  value={issue.deadline ?? ""}
                  onChange={(e) =>
                    updateIssue(issue.id, { deadline: e.target.value })
                  }
                />
              ) : issue.deadline ? (
                formattedDate(issue.deadline as unknown as Date)
              ) : (
                "—"
              )}
            </Field>

            <Field label={translation("Sprint")}>
              {editable ? (
                <Input
                  className="h-8"
                  defaultValue={issue.sprint}
                  onBlur={(e) =>
                    e.target.value !== issue.sprint &&
                    updateIssue(issue.id, { sprint: e.target.value })
                  }
                />
              ) : (
                issue.sprint || "—"
              )}
            </Field>
          </div>

          {editable && (
            <div className="border-t pt-3">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => {
                  onDelete(issue.id);
                  onClose();
                }}
              >
                <Trash2 size={14} />
                {translation("Delete issue")}
              </Button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
