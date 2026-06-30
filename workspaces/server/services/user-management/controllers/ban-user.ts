import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Bans a user from the server.
 *
 * Query params:
 *   - user_id   (uuid, required)  auth.users id of the user to ban
 *   - banned_by (uuid, required)  auth.users id of the admin performing the ban
 *   - reason    (string, required)
 *   - expires_at (ISO string, optional) for a temporary ban; omit for permanent
 *
 * Inserts into public.bans and writes a `created` row into public.ban_history.
 */
export const banUser = async (req: Request, res: Response) => {
  const { user_id, banned_by, reason, expires_at } = req.query as {
    user_id?: string;
    banned_by?: string;
    reason?: string;
    expires_at?: string;
  };

  if (!user_id || !banned_by || !reason) {
    return res
      .status(400)
      .json({ error: "user_id, banned_by and reason are required." });
  }

  const supabase = createSupabaseClient();

  // Don't allow duplicate active bans for the same user.
  const { data: existing } = await supabase
    .from("bans")
    .select("id")
    .eq("user_id", user_id)
    .limit(1);

  if (existing && existing.length > 0) {
    return res.status(409).json({ error: "User is already banned." });
  }

  const { data: ban, error } = await supabase
    .from("bans")
    .insert([
      {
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

  await supabase.from("ban_history").insert([
    {
      ban_id: ban.id,
      modified_by: banned_by,
      action_type: "created",
      new_value: ban,
      reason,
    },
  ]);

  return res.status(201).json({ msg: "User banned successfully.", ban });
};
