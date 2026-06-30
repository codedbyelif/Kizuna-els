import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Persists a new channel ordering. Only the `index` column is touched, so this
 * is safe and cheap compared to update-channels (which rewrites permissions).
 *
 * Query param:
 *   - order: JSON string of [{ id: number, index: number }, ...]
 */
export const reorderChannels = async (req: Request, res: Response) => {
  const { order } = req.query;

  if (typeof order !== "string") {
    return res
      .status(400)
      .json({ error: "order (JSON array of {id,index}) is required." });
  }

  let items: { id: number; index: number }[];
  try {
    items = JSON.parse(order);
    if (!Array.isArray(items)) throw new Error("not an array");
  } catch {
    return res.status(400).json({ error: "Invalid order payload." });
  }

  const supabase = createSupabaseClient();

  for (const item of items) {
    if (typeof item.id === "undefined" || typeof item.index === "undefined") {
      continue;
    }
    const { error } = await supabase
      .from("channels")
      .update({ index: item.index })
      .eq("id", item.id);

    if (error) {
      return res.status(400).json({ error: error.message });
    }
  }

  return res.status(200).json({ msg: "Channel order updated.", order: items });
};
