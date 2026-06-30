import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.query;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const supabase = createSupabaseClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email as string,
    password: password as string,
  });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  // Block banned users. Use a fresh service_role client: the `supabase`
  // instance above just signed in as this user, so reusing it would query
  // `bans` under that user's (RLS-restricted) context and miss the row.
  const adminClient = createSupabaseClient();
  const { data: banRows } = await adminClient
    .from("bans")
    .select("id, reason, expires_at")
    .eq("user_id", data.user.id)
    .order("created_at", { ascending: false })
    .limit(1);

  const ban = banRows?.[0];
  if (ban) {
    const expired =
      ban.expires_at && new Date(ban.expires_at).getTime() < Date.now();
    if (expired) {
      await adminClient.from("bans").delete().eq("id", ban.id);
    } else {
      return res.status(403).json({
        error: "You are banned from this server.",
        reason: ban.reason,
        banned: true,
      });
    }
  }

  const formattedUser = {
    sub: data.user.user_metadata.sub,
    email: data.user.user_metadata.email,
    username: data.user.user_metadata.username,
    photo_url: data.user.user_metadata.photo_url,
    email_verified: data.user.user_metadata.email_verified,
    phone_verified: data.user.user_metadata.phone_verified,
  };

  return res.json({
    msg: `Login successful.`,
    user: formattedUser,
    access_token: data.session?.access_token,
  });
};
