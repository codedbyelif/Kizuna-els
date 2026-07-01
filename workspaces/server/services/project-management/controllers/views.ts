import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/** Returns all saved board views, ordered by position. */
export const getViews = async (_req: Request, res: Response) => {
  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("issue_views")
    .select("*")
    .order("position", { ascending: true })
    .order("id", { ascending: true });
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ msg: "Views fetched", views: data });
};

/** Creates a new view. Query: name, filter?, group_by?, position?. */
export const createView = async (req: Request, res: Response) => {
  const { name, filter, group_by, position } = req.query as Record<
    string,
    string | undefined
  >;
  if (!name) return res.status(400).json({ error: "name is required." });
  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("issue_views")
    .insert([
      {
        name,
        filter: filter || "",
        group_by: group_by || "priority",
        position: position ? Number(position) : 0,
      },
    ])
    .select("*")
    .single();
  if (error) return res.status(400).json({ error: error.message });
  return res.status(201).json({ msg: "View created", view: data });
};

/** Updates a view. Query: id + any of name, filter, group_by, position. */
export const updateView = async (req: Request, res: Response) => {
  const { id, name, filter, group_by, position } = req.query as Record<
    string,
    string | undefined
  >;
  if (!id) return res.status(400).json({ error: "id is required." });
  const patch: Record<string, unknown> = {};
  if (name !== undefined) patch.name = name;
  if (filter !== undefined) patch.filter = filter;
  if (group_by !== undefined) patch.group_by = group_by;
  if (position !== undefined) patch.position = Number(position);
  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("issue_views")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ msg: "View updated", view: data });
};

/** Deletes a view. Query: id. */
export const deleteView = async (req: Request, res: Response) => {
  const { id } = req.query as Record<string, string | undefined>;
  if (!id) return res.status(400).json({ error: "id is required." });
  const supabase = createSupabaseClient();
  const { error } = await supabase.from("issue_views").delete().eq("id", id);
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ msg: "View deleted." });
};
