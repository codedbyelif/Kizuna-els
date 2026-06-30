import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Deletes all messages in a channel (the /clear command). Permission is checked
 * client-side via manage_messages; this endpoint performs the bulk delete with
 * the service_role key.
 *
 * Query param: channel_id (number, required)
 */
export const clearChannel = async (req: Request, res: Response) => {
  const { channel_id } = req.query as { channel_id?: string };

  if (!channel_id) {
    return res.status(400).json({ error: "channel_id is required." });
  }

  const supabase = createSupabaseClient();

  const { error, count } = await supabase
    .from("messages")
    .delete({ count: "exact" })
    .eq("channel_id", channel_id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json({ msg: "Channel cleared.", deleted: count ?? 0 });
};
