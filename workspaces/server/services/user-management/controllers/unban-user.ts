import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Lifts a user's ban.
 *
 * Query params:
 *   - user_id     (uuid, required) auth.users id of the banned user
 *   - modified_by (uuid, required) auth.users id of the admin lifting the ban
 *
 * Records an `unbanned` row in ban_history, then deletes the ban.
 */
export const unbanUser = async (req: Request, res: Response) => {
  const { user_id, modified_by } = req.query as {
    user_id?: string;
    modified_by?: string;
  };

  if (!user_id || !modified_by) {
    return res
      .status(400)
      .json({ error: "user_id and modified_by are required." });
  }

  const supabase = createSupabaseClient();

  const { data: bans, error: fetchError } = await supabase
    .from("bans")
    .select("*")
    .eq("user_id", user_id);

  if (fetchError) {
    return res.status(400).json({ error: fetchError.message });
  }
  if (!bans || bans.length === 0) {
    return res.status(404).json({ error: "User is not banned." });
  }

  for (const ban of bans) {
    // Audit the unban.
    await supabase.from("ban_history").insert([
      {
        ban_id: ban.id,
        modified_by,
        action_type: "unbanned",
        old_value: ban,
        new_value: {},
      },
    ]);
    // Detach history rows so the FK doesn't block deletion (trail kept with
    // ban_id = null), then remove the ban.
    await supabase
      .from("ban_history")
      .update({ ban_id: null })
      .eq("ban_id", ban.id);
  }

  const { error } = await supabase
    .from("bans")
    .delete()
    .eq("user_id", user_id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json({ msg: "User unbanned successfully." });
};
