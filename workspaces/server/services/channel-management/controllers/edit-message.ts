import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Edits a message's text. Allowed only if the requester owns the message
 * (user_role_id matches).
 *
 * Query: message_id (number), user_role_id (number), message (string)
 */
export const editMessage = async (req: Request, res: Response) => {
  const { message_id, user_role_id, message } = req.query as Record<
    string,
    string | undefined
  >;

  if (!message_id || !user_role_id || typeof message === "undefined") {
    return res
      .status(400)
      .json({ error: "message_id, user_role_id and message are required." });
  }

  const supabase = createSupabaseClient();

  const { data: msg, error: fetchError } = await supabase
    .from("messages")
    .select("id, user_role_id")
    .eq("id", message_id)
    .single();

  if (fetchError || !msg) {
    return res.status(404).json({ error: "Message not found." });
  }

  if (String(msg.user_role_id) !== String(user_role_id)) {
    return res
      .status(403)
      .json({ error: "You can only edit your own messages." });
  }

  const { error } = await supabase
    .from("messages")
    .update({ message })
    .eq("id", message_id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json({ msg: "Message updated.", id: Number(message_id), message });
};
