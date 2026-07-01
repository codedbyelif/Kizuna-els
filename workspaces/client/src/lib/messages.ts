import { useGlobalContext } from "@/context/GlobalContext";
import { createSupabaseClient } from "../../../shared/src/supabase/createClient";
import { v4 as uuidv4 } from "uuid";
import { apiHandler } from "./handlers/api";

/**
 * Deletes all messages in a channel (the /clear command). `byRoleId` +
 * `byUsername` attribute the audit message posted to the server's log channel.
 */
export async function clearChannel(
  channel_id: number,
  byRoleId?: number,
  byUsername?: string,
) {
  return apiHandler(
    "/api/channel-management/clear-channel",
    { channel_id, by_role_id: byRoleId, by: byUsername },
    "POST",
  );
}

/** Deletes a single message (own message, or with manage_messages). */
export async function deleteMessage(
  message_id: number,
  user_role_id: number,
  can_manage = false,
) {
  return apiHandler(
    "/api/channel-management/delete-message",
    { message_id, user_role_id, can_manage },
    "POST",
  );
}

/** Pins or unpins a message (manage_messages). */
export async function pinMessage(message_id: number, pinned: boolean) {
  return apiHandler(
    "/api/channel-management/pin-message",
    { message_id, pinned },
    "POST",
  );
}

/** Edits your own message's text. */
export async function editMessage(
  message_id: number,
  user_role_id: number,
  message: string,
) {
  return apiHandler(
    "/api/channel-management/edit-message",
    { message_id, user_role_id, message },
    "POST",
  );
}

const supabase = createSupabaseClient();

async function uploadFiles(files: File[]): Promise<string[]> {
  const fileUrls: string[] = [];

  for (const file of files) {
    const randomFileName = `${uuidv4()}-${file.name}`;

    const { data, error } = await supabase.storage
      .from("files")
      .upload(`images/${randomFileName}`, file);

    if (error) {
      console.error("File upload error:", error.message);
      continue;
    }

    const fileUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/files/${data.path}`;
    fileUrls.push(fileUrl);
  }

  return fileUrls;
}

export async function sendMessage(
  inputValue: string,
  files: File[],
  user_id: number,
  channel_id: number,
  // Already-hosted media URLs (e.g. Tenor GIFs) sent as-is, no upload needed.
  extraUrls: string[] = [],
  // Id of the message being replied to, if any.
  replyTo: number | null = null
) {
  const uploadedUrls = await uploadFiles(files);
  const fileUrls = [...uploadedUrls, ...extraUrls];

  const { data: user_role, error: userRolesError } = await supabase
    .from("user_roles")
    .select("id")
    .eq("id", user_id)
    .single();

  if (userRolesError) {
    console.error("Error fetching user roles:", userRolesError);
    return;
  }

  const { data, error } = await supabase.from("messages").insert([
    {
      message: inputValue,
      files: fileUrls.length > 0 ? fileUrls : [],
      user_role_id: user_role.id,
      channel_id,
      reply_to: replyTo,
    },
  ]);

  if (error) {
    console.error("Supabase insert error:", error.message);
    return;
  }

  return { msg: "Message successfully sent" };
}
