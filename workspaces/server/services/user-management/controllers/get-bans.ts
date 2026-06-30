import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Returns all active bans, enriched with the banned user's profile info
 * (username, email, avatar) and the banning admin's username, so the Ban
 * System settings page can render a readable list.
 */
export const getBans = async (_req: Request, res: Response) => {
  const supabase = createSupabaseClient();

  const { data: bans, error } = await supabase
    .from("bans")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  // Build a uuid -> profile map from auth users so we can attach names.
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

  const enriched = (bans || []).map((b) => {
    const target = usersById.get(b.user_id);
    const admin = usersById.get(b.banned_by);
    return {
      ...b,
      username: target?.username || "Unknown",
      email: target?.email || "",
      photo_url: target?.photo_url || "",
      banned_by_username: admin?.username || "Unknown",
    };
  });

  return res.json({ msg: "Bans fetched successfully", bans: enriched });
};
