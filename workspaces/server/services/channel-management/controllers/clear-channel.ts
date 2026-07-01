import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Deletes all messages in a channel (the /clear command). Permission is checked
 * client-side via manage_messages; this endpoint performs the bulk delete with
 * the service_role key.
 *
 * After clearing, if the server has a log channel configured
 * (server_details.log_channel + log_enabled), an audit message is posted there:
 * "🧹 #<channel> was cleared by <user>".
 *
 * Query params:
 *   - channel_id  (number, required)  channel being cleared
 *   - by_role_id  (number, optional)  user_role id of the actor (to attribute
 *                                     the log message + skip logging if absent)
 */
export const clearChannel = async (req: Request, res: Response) => {
  const { channel_id, by_role_id, by } = req.query as {
    channel_id?: string;
    by_role_id?: string;
    by?: string;
  };

  if (!channel_id) {
    return res.status(400).json({ error: "channel_id is required." });
  }

  const supabase = createSupabaseClient();

  // Name of the channel being cleared (for the log message).
  const { data: clearedChannel } = await supabase
    .from("channels")
    .select("channel_name")
    .eq("id", channel_id)
    .single();

  const { error, count } = await supabase
    .from("messages")
    .delete({ count: "exact" })
    .eq("channel_id", channel_id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  // Post an audit line to the configured log channel (best-effort).
  try {
    const { data: server } = await supabase
      .from("server_details")
      .select("log_enabled, log_channel")
      .single();

    if (server?.log_enabled && server.log_channel && by_role_id) {
      const { data: logChannel } = await supabase
        .from("channels")
        .select("id")
        .eq("channel_name", server.log_channel)
        .single();

      // Don't log a clear of the log channel into itself.
      if (logChannel && String(logChannel.id) !== String(channel_id)) {
        const time = new Date().toLocaleString("tr-TR", {
          timeZone: "Europe/Istanbul",
        });
        const who = by ? ` — ${by}` : "";
        await supabase.from("messages").insert({
          message: `🧹 #${clearedChannel?.channel_name ?? channel_id} kanalı temizlendi${who} · ${time}`,
          files: [],
          user_role_id: Number(by_role_id),
          channel_id: logChannel.id,
        });
      }
    }
  } catch {
    /* logging is best-effort; never fail the clear because of it */
  }

  return res.json({ msg: "Channel cleared.", deleted: count ?? 0 });
};
