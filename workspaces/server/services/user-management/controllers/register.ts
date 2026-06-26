import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";
import { v4 as uuidv4 } from "uuid";

export const register = async (req: Request, res: Response) => {
  const { username, email, password } = req.body;
  const photoFile = req.file;

  if (!username || !email || !password) {
    return res.status(400).json({ error: "All fields are required." });
  }

  const supabase = createSupabaseClient();
  let publicUrl: string;

  if (photoFile) {
    const fileExtension = photoFile.originalname.split(".").pop();
    const fileName = `${uuidv4()}.${fileExtension}`;

    const filePath = `avatars/${fileName}`;
    const { data, error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, photoFile.buffer, { contentType: photoFile.mimetype });

    if (uploadError) {
      return res.status(400).json({ error: uploadError.message });
    }

    publicUrl = supabase.storage.from("avatars").getPublicUrl(filePath).data.publicUrl;
  } else {
    publicUrl = supabase.storage.from("default").getPublicUrl("profile-picture").data.publicUrl;
  }

  const { data: userData, error: signUpError } = await supabase.auth.signUp({
    email: email,
    password: password,
    options: {
      data: {
        username: username,
        photo_url: publicUrl,
      },
    },
  });

  if (signUpError) {
    return res.status(400).json({ error: signUpError.message });
  }

  if (!userData || !userData.user) {
    return res.status(500).json({ error: "User registration failed, no user data returned." });
  }

  // Assign the new user a default role so they appear in user_roles and can
  // send messages. Pick the lowest-privilege role (smallest power_level) to
  // avoid granting elevated permissions on signup.
  //
  // Use a fresh service-role client: the `supabase` instance above has just
  // performed signUp, which sets its auth session to the new (authenticated)
  // user, so further writes would run as that user and hit RLS on user_roles.
  const adminSupabase = createSupabaseClient();

  const { data: roles } = await adminSupabase
    .from("roles")
    .select("id, permissions");

  if (roles && roles.length > 0) {
    const defaultRole = roles.reduce((lowest, role) => {
      const power = (role.permissions as { power_level?: number })?.power_level ?? Infinity;
      const lowestPower =
        (lowest.permissions as { power_level?: number })?.power_level ?? Infinity;
      return power < lowestPower ? role : lowest;
    });

    await adminSupabase.from("user_roles").insert([
      {
        user_id: userData.user.id,
        role_id: defaultRole.id,
      },
    ]);
  }

  const formattedUser = {
    sub: userData.user.user_metadata.sub,
    email: userData.user.user_metadata.email,
    username: userData.user.user_metadata.username,
    photo_url: userData.user.user_metadata.photo_url,
    email_verified: userData.user.user_metadata.email_verified,
    phone_verified: userData.user.user_metadata.phone_verified,
  };

  return res.json({
    msg: "User created successfully.",
    user: formattedUser,
    access_token: userData.session?.access_token,
  });
};
