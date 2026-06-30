import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Lifts a user's channel ban.
 *
 * Query params:
 *   - channel_id  (number, required)
 *   - user_id     (uuid, required)
 *   - modified_by (uuid, required)  admin lifting the ban
 */
export const unbanChannel = async (req: Request, res: Response) => {
  const { channel_id, user_id, modified_by } = req.query as Record<
    string,
    string | undefined
  >;

  if (!channel_id || !user_id || !modified_by) {
    return res
      .status(400)
      .json({ error: "channel_id, user_id and modified_by are required." });
  }

  const supabase = createSupabaseClient();

  const { data: bans, error: fetchError } = await supabase
    .from("channel_bans")
    .select("*")
    .eq("channel_id", channel_id)
    .eq("user_id", user_id);

  if (fetchError) {
    return res.status(400).json({ error: fetchError.message });
  }
  if (!bans || bans.length === 0) {
    return res
      .status(404)
      .json({ error: "User is not banned from this channel." });
  }

  for (const ban of bans) {
    await supabase.from("channel_ban_history").insert([
      {
        channel_ban_id: ban.id,
        modified_by,
        action_type: "unbanned",
        old_value: ban,
        new_value: {},
      },
    ]);
  }

  const { error } = await supabase
    .from("channel_bans")
    .delete()
    .eq("channel_id", channel_id)
    .eq("user_id", user_id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json({ msg: "User unbanned from channel successfully." });
};
