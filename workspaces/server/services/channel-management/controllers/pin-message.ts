import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Pins or unpins a message. Permission (manage_messages) is checked client-side.
 *
 * Query: message_id (number), pinned ("true"|"false")
 */
export const pinMessage = async (req: Request, res: Response) => {
  const { message_id, pinned } = req.query as Record<string, string | undefined>;

  if (!message_id || typeof pinned === "undefined") {
    return res
      .status(400)
      .json({ error: "message_id and pinned are required." });
  }

  const supabase = createSupabaseClient();

  const { error } = await supabase
    .from("messages")
    .update({ pinned: pinned === "true" })
    .eq("id", message_id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json({
    msg: pinned === "true" ? "Message pinned." : "Message unpinned.",
    id: Number(message_id),
    pinned: pinned === "true",
  });
};
