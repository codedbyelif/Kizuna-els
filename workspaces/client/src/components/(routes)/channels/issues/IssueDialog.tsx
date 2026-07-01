"use client";

import { useEffect, useState } from "react";
import { ListTodo } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useTranslation } from "@/hooks/useTranslation";
import {
  Issue,
  IssueAssignee,
  IssueLabel,
  NewIssueInput,
} from "@/hooks/useIssues";

// Priority levels with their dot colors (P0 = most urgent).
export const PRIORITY_OPTIONS = [
  { value: "P0", color: "#ef4444" }, // red
  { value: "P1", color: "#f97316" }, // orange
  { value: "P2", color: "#eab308" }, // yellow
  { value: "P3", color: "#a1a1aa" }, // zinc/grey
];

interface Props {
  open: boolean;
  onClose: () => void;
  editing: Issue | null;
  parentId: number | null;
  labels: IssueLabel[];
  members: IssueAssignee[];
  createIssue: (input: NewIssueInput) => Promise<any>;
  updateIssue: (id: number, patch: Partial<NewIssueInput>) => Promise<any>;
  assignUser: (issueId: number, userId: string) => Promise<any>;
  unassignUser: (issueId: number, userId: string) => Promise<any>;
  addLabel: (issueId: number, labelId: number) => Promise<any>;
  removeLabel: (issueId: number, labelId: number) => Promise<any>;
}

export function IssueDialog({
  open,
  onClose,
  editing,
  parentId,
  labels,
  members,
  createIssue,
  updateIssue,
  assignUser,
  unassignUser,
  addLabel,
  removeLabel,
}: Props) {
  const translation = useTranslation();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [priority, setPriority] = useState("none");
  const [size, setSize] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [deadline, setDeadline] = useState("");
  const [sprint, setSprint] = useState("");
  const [links, setLinks] = useState<string[]>([]);
  const [newLink, setNewLink] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(editing?.title ?? "");
    setDescription(editing?.description ?? "");
    setStatus(editing?.status ?? "todo");
    setPriority(editing?.priority ?? "none");
    setSize(editing?.size ?? "");
    setStartDate(editing?.start_date ?? "");
    setEndDate(editing?.end_date ?? "");
    setDeadline(editing?.deadline ?? "");
    setSprint(editing?.sprint ?? "");
    setLinks(editing?.links ?? []);
    setNewLink("");
  }, [open, editing]);

  const assignedIds = new Set((editing?.assignees ?? []).map((a) => a.id));
  const labelIds = new Set((editing?.labels ?? []).map((l) => l.id));

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload: NewIssueInput = {
        title: title.trim(),
        description,
        status,
        priority,
        size,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        deadline: deadline || undefined,
        sprint,
        links,
        parent_id: parentId,
      };
      if (editing) {
        await updateIssue(editing.id, payload);
      } else {
        await createIssue(payload);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[88vh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        {/* Header */}
        <DialogHeader className="border-b px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <ListTodo size={18} />
            </span>
            <DialogTitle className="text-lg">
              {editing
                ? translation("Edit issue")
                : parentId
                  ? translation("Add sub-issue")
                  : translation("New issue")}
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-7 px-6 py-5">
          {/* --- Details --- */}
          <section className="space-y-4">
            <div className="grid gap-2">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {translation("Title")}
              </Label>
              <Input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={translation("Issue title")}
                className="h-11 text-base font-medium"
              />
            </div>

            <div className="grid gap-2">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {translation("Description")}
              </Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder={translation("Add more detail…")}
              />
            </div>
          </section>

          {/* --- Classification --- */}
          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {translation("Classification")}
            </h4>
            <div className="grid grid-cols-3 gap-3 rounded-xl border bg-secondary/30 p-4">
              <div className="grid gap-1.5">
                <Label className="text-xs">{translation("Status")}</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">{translation("To do")}</SelectItem>
                    <SelectItem value="in_progress">
                      {translation("In progress")}
                    </SelectItem>
                    <SelectItem value="test">{translation("Test")}</SelectItem>
                    <SelectItem value="review">
                      {translation("In review")}
                    </SelectItem>
                    <SelectItem value="done">{translation("Done")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs">{translation("Priority")}</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger>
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
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs">{translation("Size")}</Label>
                <Select
                  value={size || "none"}
                  onValueChange={(v) => setSize(v === "none" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    <SelectItem value="S">S</SelectItem>
                    <SelectItem value="M">M</SelectItem>
                    <SelectItem value="L">L</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>

          {/* --- Timeline --- */}
          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {translation("Timeline")}
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-1.5">
                <Label className="text-xs">{translation("Start date")}</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs">{translation("End Date")}</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs text-red-500/90">
                  {translation("Deadline")}
                </Label>
                <Input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs">{translation("Sprint")}</Label>
              <Input
                value={sprint}
                onChange={(e) => setSprint(e.target.value)}
                placeholder={translation("e.g. Sprint 7")}
              />
            </div>
          </section>

          {/* --- Attachment links --- */}
          <section className="grid gap-2">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {translation("Links")}
            </Label>
            {links.length > 0 && (
              <ul className="space-y-1">
                {links.map((l, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 rounded-md border px-2 py-1 text-sm"
                  >
                    <span className="flex-1 truncate text-primary">{l}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setLinks(links.filter((_, idx) => idx !== i))
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <Input
                value={newLink}
                onChange={(e) => setNewLink(e.target.value)}
                placeholder="https://…"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newLink.trim()) {
                    e.preventDefault();
                    setLinks([...links, newLink.trim()]);
                    setNewLink("");
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (newLink.trim()) {
                    setLinks([...links, newLink.trim()]);
                    setNewLink("");
                  }
                }}
              >
                {translation("Add")}
              </Button>
            </div>
          </section>

          {/* Assignees + labels: editable only for an existing issue (need id). */}
          {editing ? (
            <section className="space-y-4">
              <div className="grid gap-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {translation("Assignees")}
                </Label>
                <div className="flex flex-wrap gap-2">
                  {members.map((m) => {
                    const on = assignedIds.has(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          on
                            ? unassignUser(editing.id, m.id)
                            : assignUser(editing.id, m.id)
                        }
                        className={`flex items-center gap-1.5 rounded-full border px-2 py-1 text-sm transition-colors ${
                          on
                            ? "border-primary bg-primary/10"
                            : "border-border hover:bg-secondary"
                        }`}
                      >
                        <Avatar className="size-5">
                          <AvatarImage src={m.photo_url} alt={m.username} />
                          <AvatarFallback className="text-[9px]">
                            {m.username?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        {m.username}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-2">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {translation("Labels")}
                </Label>
                <div className="flex flex-wrap gap-2">
                  {labels.map((l) => {
                    const on = labelIds.has(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() =>
                          on
                            ? removeLabel(editing.id, l.id)
                            : addLabel(editing.id, l.id)
                        }
                      >
                        <Badge
                          variant="outline"
                          style={{
                            borderColor: l.color,
                            color: l.color,
                            opacity: on ? 1 : 0.45,
                          }}
                        >
                          {l.name}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          ) : (
            <p className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
              {translation("Assignees and labels can be set after creating.")}
            </p>
          )}
        </div>

        <DialogFooter className="border-t px-6 py-4">
          <Button variant="outline" onClick={onClose}>
            {translation("Cancel")}
          </Button>
          <Button onClick={handleSave} disabled={saving || !title.trim()}>
            {editing ? translation("Save") : translation("Create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
