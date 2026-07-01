import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/** Assigns a user to an issue. Query: issue_id, user_id. */
export const assignUser = async (req: Request, res: Response) => {
  const { issue_id, user_id } = req.query as Record<string, string | undefined>;
  if (!issue_id || !user_id) {
    return res.status(400).json({ error: "issue_id and user_id are required." });
  }
  const supabase = createSupabaseClient();
  const { error } = await supabase
    .from("issue_assignees")
    .upsert(
      { issue_id: Number(issue_id), user_id },
      { onConflict: "issue_id,user_id", ignoreDuplicates: true },
    );
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ msg: "User assigned." });
};

/** Removes a user from an issue. Query: issue_id, user_id. */
export const unassignUser = async (req: Request, res: Response) => {
  const { issue_id, user_id } = req.query as Record<string, string | undefined>;
  if (!issue_id || !user_id) {
    return res.status(400).json({ error: "issue_id and user_id are required." });
  }
  const supabase = createSupabaseClient();
  const { error } = await supabase
    .from("issue_assignees")
    .delete()
    .eq("issue_id", issue_id)
    .eq("user_id", user_id);
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ msg: "User unassigned." });
};
