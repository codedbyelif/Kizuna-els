import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";
import { parseLinks } from "./create-issue";

/**
 * Updates an issue. Only the fields present in the query are changed.
 * Query: id (required), plus any of title, description, status, priority,
 * size, start_date, end_date, sprint, parent_id.
 */
export const updateIssue = async (req: Request, res: Response) => {
  const q = req.query as Record<string, string | undefined>;

  if (!q.id) {
    return res.status(400).json({ error: "id is required." });
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (q.title !== undefined) patch.title = q.title;
  if (q.description !== undefined) patch.description = q.description;
  if (q.status !== undefined) patch.status = q.status;
  if (q.priority !== undefined) patch.priority = q.priority;
  if (q.size !== undefined) patch.size = q.size;
  if (q.start_date !== undefined) patch.start_date = q.start_date || null;
  if (q.end_date !== undefined) patch.end_date = q.end_date || null;
  if (q.deadline !== undefined) patch.deadline = q.deadline || null;
  if (q.sprint !== undefined) patch.sprint = q.sprint;
  if (q.links !== undefined) patch.links = parseLinks(q.links);
  if (q.parent_id !== undefined)
    patch.parent_id = q.parent_id ? Number(q.parent_id) : null;

  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("issues")
    .update(patch)
    .eq("id", q.id)
    .select("*")
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json({ msg: "Issue updated", issue: data });
};
