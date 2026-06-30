import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Returns all active channel bans, enriched with the banned user's profile and
 * the channel name, for the Ban System settings page.
 */
export const getChannelBans = async (_req: Request, res: Response) => {
  const supabase = createSupabaseClient();

  const { data: bans, error } = await supabase
    .from("channel_bans")
    .select("*, channels(channel_name)")
    .order("created_at", { ascending: false });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  const { data: usersData } = await supabase.auth.admin.listUsers();
  const usersById = new Map(
    (usersData?.users || []).map((u) => [
      u.id,
      {
        username: u.user_metadata?.username,
        email: u.user_metadata?.email || u.email,
        photo_url: u.user_metadata?.photo_url,
      },
    ]),
  );

  const enriched = (bans || []).map((b: any) => {
    const target = usersById.get(b.user_id);
    const admin = usersById.get(b.banned_by);
    return {
      ...b,
      channel_name: b.channels?.channel_name || "Unknown",
      username: target?.username || "Unknown",
      email: target?.email || "",
      photo_url: target?.photo_url || "",
      banned_by_username: admin?.username || "Unknown",
    };
  });

  return res.json({ msg: "Channel bans fetched successfully", bans: enriched });
};
