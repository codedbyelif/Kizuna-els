import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/** Deletes an issue (its sub-issues, assignees and label links cascade). */
export const deleteIssue = async (req: Request, res: Response) => {
  const { id } = req.query as { id?: string };
  if (!id) return res.status(400).json({ error: "id is required." });

  const supabase = createSupabaseClient();
  const { error } = await supabase.from("issues").delete().eq("id", id);
  if (error) return res.status(400).json({ error: error.message });

  return res.json({ msg: "Issue deleted", id: Number(id) });
};
