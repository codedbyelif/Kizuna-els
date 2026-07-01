import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

// Attachment links arrive as a JSON-stringified array (client apiHandler
// stringifies objects/arrays). Parse defensively → string[].
export function parseLinks(raw?: string): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Creates an issue. Only title + created_by are required; other fields are
 * optional. Query params: title, description, status, priority, size,
 * start_date, end_date, sprint, parent_id, created_by.
 */
export const createIssue = async (req: Request, res: Response) => {
  const q = req.query as Record<string, string | undefined>;

  if (!q.title) {
    return res.status(400).json({ error: "title is required." });
  }

  const supabase = createSupabaseClient();

  const { data, error } = await supabase
    .from("issues")
    .insert([
      {
        title: q.title,
        description: q.description ?? "",
        status: q.status || "todo",
        priority: q.priority || "none",
        size: q.size ?? "",
        start_date: q.start_date || null,
        end_date: q.end_date || null,
        deadline: q.deadline || null,
        sprint: q.sprint ?? "",
        links: parseLinks(q.links),
        parent_id: q.parent_id ? Number(q.parent_id) : null,
        created_by: q.created_by || null,
      },
    ])
    .select("*")
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.status(201).json({ msg: "Issue created", issue: data });
};
