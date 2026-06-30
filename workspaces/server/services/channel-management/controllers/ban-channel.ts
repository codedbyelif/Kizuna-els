import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Bans a user from a single channel (read-only effect — they can still see the
 * channel but cannot send messages there). Independent of the server-wide ban.
 *
 * Query params:
 *   - channel_id (number, required)
 *   - user_id    (uuid, required)   user being banned
 *   - banned_by  (uuid, required)   admin performing the ban
 *   - reason     (string, required)
 *   - expires_at (ISO string, optional) for a temporary ban
 */
export const banChannel = async (req: Request, res: Response) => {
  const { channel_id, user_id, banned_by, reason, expires_at } =
    req.query as Record<string, string | undefined>;

  if (!channel_id || !user_id || !banned_by || !reason) {
    return res.status(400).json({
      error: "channel_id, user_id, banned_by and reason are required.",
    });
  }

  const supabase = createSupabaseClient();

  const { data: existing } = await supabase
    .from("channel_bans")
    .select("id")
    .eq("channel_id", channel_id)
    .eq("user_id", user_id)
    .limit(1);

  if (existing && existing.length > 0) {
    return res
      .status(409)
      .json({ error: "User is already banned from this channel." });
  }

  const { data: ban, error } = await supabase
    .from("channel_bans")
    .insert([
      {
        channel_id: Number(channel_id),
        user_id,
        banned_by,
        reason,
        expires_at: expires_at || null,
      },
    ])
    .select("*")
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  await supabase.from("channel_ban_history").insert([
    {
      channel_ban_id: ban.id,
      modified_by: banned_by,
      action_type: "created",
      new_value: ban,
      reason,
    },
  ]);

  return res
    .status(201)
    .json({ msg: "User banned from channel successfully.", ban });
};
