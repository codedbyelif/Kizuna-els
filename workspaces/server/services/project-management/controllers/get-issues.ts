import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Returns all issues with their assignees (enriched with user profiles) and
 * labels, in one call, ordered by creation.
 */
export const getIssues = async (_req: Request, res: Response) => {
  const supabase = createSupabaseClient();

  const { data: issues, error } = await supabase
    .from("issues")
    .select(
      `id, title, description, status, priority, size, start_date, end_date,
       deadline, sprint, links, parent_id, created_by, created_at, updated_at,
       assignees:issue_assignees(user_id),
       labels:issue_label_links(label:issue_labels(id, name, color))`,
    )
    .order("created_at", { ascending: true });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  // Attach assignee profiles (username/photo) from auth users.
  const { data: usersData } = await supabase.auth.admin.listUsers();
  const usersById = new Map(
    (usersData?.users || []).map((u) => [
      u.id,
      {
        id: u.id,
        username: u.user_metadata?.username || u.email,
        photo_url: u.user_metadata?.photo_url || "",
      },
    ]),
  );

  const enriched = (issues || []).map((i: any) => ({
    ...i,
    assignees: (i.assignees || [])
      .map((a: any) => usersById.get(a.user_id))
      .filter(Boolean),
    labels: (i.labels || []).map((l: any) => l.label).filter(Boolean),
  }));

  return res.json({ msg: "Issues fetched", issues: enriched });
};
