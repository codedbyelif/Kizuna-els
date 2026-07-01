import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/** Returns all server-wide issue labels. */
export const getLabels = async (_req: Request, res: Response) => {
  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("issue_labels")
    .select("*")
    .order("id");
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ msg: "Labels fetched", labels: data });
};

/** Creates a new label. Query: name, color. */
export const createLabel = async (req: Request, res: Response) => {
  const { name, color } = req.query as Record<string, string | undefined>;
  if (!name) return res.status(400).json({ error: "name is required." });
  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("issue_labels")
    .insert([{ name, color: color || "#6b7280" }])
    .select("*")
    .single();
  if (error) return res.status(400).json({ error: error.message });
  return res.status(201).json({ msg: "Label created", label: data });
};

/** Adds a label to an issue. Query: issue_id, label_id. */
export const addLabel = async (req: Request, res: Response) => {
  const { issue_id, label_id } = req.query as Record<string, string | undefined>;
  if (!issue_id || !label_id) {
    return res.status(400).json({ error: "issue_id and label_id are required." });
  }
  const supabase = createSupabaseClient();
  const { error } = await supabase
    .from("issue_label_links")
    .upsert(
      { issue_id: Number(issue_id), label_id: Number(label_id) },
      { onConflict: "issue_id,label_id", ignoreDuplicates: true },
    );
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ msg: "Label added." });
};

/** Removes a label from an issue. Query: issue_id, label_id. */
export const removeLabel = async (req: Request, res: Response) => {
  const { issue_id, label_id } = req.query as Record<string, string | undefined>;
  if (!issue_id || !label_id) {
    return res.status(400).json({ error: "issue_id and label_id are required." });
  }
  const supabase = createSupabaseClient();
  const { error } = await supabase
    .from("issue_label_links")
    .delete()
    .eq("issue_id", issue_id)
    .eq("label_id", label_id);
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ msg: "Label removed." });
};
