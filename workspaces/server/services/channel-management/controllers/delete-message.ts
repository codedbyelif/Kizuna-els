import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Deletes a single message. Allowed if the requester owns the message
 * (user_role_id matches) OR has manage_messages (passed as can_manage=true).
 *
 * Query: message_id (number, required), user_role_id (number, required),
 *        can_manage ("true"|"false", optional)
 */
export const deleteMessage = async (req: Request, res: Response) => {
  const { message_id, user_role_id, can_manage } = req.query as Record<
    string,
    string | undefined
  >;

  if (!message_id || !user_role_id) {
    return res
      .status(400)
      .json({ error: "message_id and user_role_id are required." });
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

  const isOwner = String(msg.user_role_id) === String(user_role_id);
  if (!isOwner && can_manage !== "true") {
    return res
      .status(403)
      .json({ error: "You can only delete your own messages." });
  }

  const { error } = await supabase
    .from("messages")
    .delete()
    .eq("id", message_id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json({ msg: "Message deleted.", id: Number(message_id) });
};
