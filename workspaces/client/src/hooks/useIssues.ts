"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createSupabaseClient } from "@shared/supabase/createClient";
import { apiHandler } from "@/lib/handlers/api";
import { useGlobalContext } from "@/context/GlobalContext";
import { getCurrentAccountToken } from "@/lib/utils";

export interface IssueLabel {
  id: number;
  name: string;
  color: string;
}
export interface IssueAssignee {
  id: string;
  username: string;
  photo_url: string;
}
export interface Issue {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  size: string;
  start_date: string | null;
  end_date: string | null;
  deadline: string | null;
  sprint: string;
  links: string[];
  parent_id: number | null;
  created_by: string | null;
  created_at: string;
  assignees: IssueAssignee[];
  labels: IssueLabel[];
}

export interface NewIssueInput {
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  size?: string;
  start_date?: string;
  end_date?: string;
  deadline?: string;
  sprint?: string;
  links?: string[];
  parent_id?: number | null;
}

export interface IssueView {
  id: number;
  name: string;
  filter: string;
  group_by: string; // priority | status | none
  position: number;
}

/**
 * Loads the server-wide issue board and exposes CRUD + assignee/label actions.
 * Live-updates via postgres_changes on the issue tables (re-fetches on change).
 */
export function useIssues() {
  const { currentUser, currentServer } = useGlobalContext();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [labels, setLabels] = useState<IssueLabel[]>([]);
  const [views, setViews] = useState<IssueView[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const myId = getCurrentAccountToken(currentServer);
  const canManageIssues = !!currentUser?.role?.permissions?.manage_issues;

  // Everyone in the server, for the assignee picker (from roles[].users[]).
  const members = useMemo(() => {
    const seen = new Set<string>();
    const out: IssueAssignee[] = [];
    (currentServer?.roles || []).forEach((r) =>
      (r.users || []).forEach((u: any) => {
        if (u.id && !seen.has(u.id)) {
          seen.add(u.id);
          out.push({ id: u.id, username: u.username, photo_url: u.photo_url });
        }
      }),
    );
    return out;
  }, [currentServer]);

  const fetchIssues = useCallback(async () => {
    const res = await apiHandler(
      "/api/project-management/get-issues",
      null,
      "GET",
    );
    setIssues(res?.issues || []);
  }, []);

  const fetchLabels = useCallback(async () => {
    const res = await apiHandler(
      "/api/project-management/get-labels",
      null,
      "GET",
    );
    setLabels(res?.labels || []);
  }, []);

  const fetchViews = useCallback(async () => {
    const res = await apiHandler(
      "/api/project-management/get-views",
      null,
      "GET",
    );
    setViews(res?.views || []);
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      await Promise.all([fetchIssues(), fetchLabels(), fetchViews()]);
    } finally {
      setIsLoading(false);
    }
  }, [fetchIssues, fetchLabels, fetchViews]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Live board: any change to the issue tables re-pulls the list.
  useEffect(() => {
    const supabase = createSupabaseClient();
    const sub = supabase
      .channel("issues-board")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "issues" },
        () => fetchIssues(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "issue_assignees" },
        () => fetchIssues(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "issue_label_links" },
        () => fetchIssues(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "issue_views" },
        () => fetchViews(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(sub);
    };
  }, [fetchIssues, fetchViews]);

  const createIssue = useCallback(
    async (input: NewIssueInput) => {
      const res = await apiHandler(
        "/api/project-management/create-issue",
        { ...input, created_by: myId },
        "POST",
      );
      await fetchIssues();
      return res;
    },
    [myId, fetchIssues],
  );

  const updateIssue = useCallback(
    async (id: number, patch: Partial<NewIssueInput>) => {
      const res = await apiHandler(
        "/api/project-management/update-issue",
        { id, ...patch },
        "PUT",
      );
      await fetchIssues();
      return res;
    },
    [fetchIssues],
  );

  const deleteIssue = useCallback(
    async (id: number) => {
      const res = await apiHandler(
        "/api/project-management/delete-issue",
        { id },
        "DELETE",
      );
      await fetchIssues();
      return res;
    },
    [fetchIssues],
  );

  const assignUser = useCallback(
    (issue_id: number, user_id: string) =>
      apiHandler(
        "/api/project-management/assign-user",
        { issue_id, user_id },
        "POST",
      ).then(() => fetchIssues()),
    [fetchIssues],
  );
  const unassignUser = useCallback(
    (issue_id: number, user_id: string) =>
      apiHandler(
        "/api/project-management/unassign-user",
        { issue_id, user_id },
        "POST",
      ).then(() => fetchIssues()),
    [fetchIssues],
  );
  const addLabel = useCallback(
    (issue_id: number, label_id: number) =>
      apiHandler(
        "/api/project-management/add-label",
        { issue_id, label_id },
        "POST",
      ).then(() => fetchIssues()),
    [fetchIssues],
  );
  const removeLabel = useCallback(
    (issue_id: number, label_id: number) =>
      apiHandler(
        "/api/project-management/remove-label",
        { issue_id, label_id },
        "POST",
      ).then(() => fetchIssues()),
    [fetchIssues],
  );

  const createView = useCallback(
    (input: Partial<IssueView> & { name: string }) =>
      apiHandler(
        "/api/project-management/create-view",
        {
          name: input.name,
          filter: input.filter || "",
          group_by: input.group_by || "priority",
          position: input.position ?? views.length,
        },
        "POST",
      ).then(() => fetchViews()),
    [views.length, fetchViews],
  );
  const updateView = useCallback(
    (id: number, patch: Partial<IssueView>) =>
      apiHandler(
        "/api/project-management/update-view",
        { id, ...patch },
        "PUT",
      ).then(() => fetchViews()),
    [fetchViews],
  );
  const deleteView = useCallback(
    (id: number) =>
      apiHandler(
        "/api/project-management/delete-view",
        { id },
        "DELETE",
      ).then(() => fetchViews()),
    [fetchViews],
  );

  const canEdit = useCallback(
    (issue: Issue) => canManageIssues || issue.created_by === myId,
    [canManageIssues, myId],
  );

  return {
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
    refresh,
  };
}

/**
 * Filters issues by a GitHub-style query string. Supported tokens:
 *   status:done  -status:done   priority:P1  -priority:P1
 *   label:bug    -label:bug     assignee:<id>   size:M
 *   is:open (not done) / is:closed (done) / -is:done  (and negations)
 * Any bare word is a case-insensitive substring match on the title.
 * Tokens are ANDed; a match keeps the issue.
 */
export function filterIssues(list: Issue[], query: string): Issue[] {
  const tokens = (query || "").trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return list;

  return list.filter((i) => {
    for (const raw of tokens) {
      const neg = raw.startsWith("-");
      const tok = neg ? raw.slice(1) : raw;
      const [key, ...rest] = tok.split(":");
      const val = rest.join(":").toLowerCase();

      let matched: boolean;
      if (rest.length === 0) {
        // Bare word → title substring.
        matched = (i.title || "").toLowerCase().includes(key.toLowerCase());
      } else {
        switch (key.toLowerCase()) {
          case "status":
            matched = (i.status || "todo").toLowerCase() === val;
            break;
          case "priority":
            matched = (i.priority || "none").toLowerCase() === val;
            break;
          case "size":
            matched = (i.size || "").toLowerCase() === val;
            break;
          case "sprint":
            matched = (i.sprint || "").toLowerCase() === val;
            break;
          case "label":
            matched = i.labels.some((l) => l.name.toLowerCase() === val);
            break;
          case "assignee":
            matched = i.assignees.some(
              (a) =>
                a.id.toLowerCase() === val ||
                (a.username || "").toLowerCase() === val,
            );
            break;
          case "is":
            if (val === "closed" || val === "done")
              matched = (i.status || "") === "done";
            else if (val === "open")
              matched = (i.status || "") !== "done";
            else matched = true; // ignore unknown is: filters (e.g. is:pr)
            break;
          default:
            matched = true; // unknown key → ignore token
        }
      }
      if (neg ? matched : !matched) return false;
    }
    return true;
  });
}
