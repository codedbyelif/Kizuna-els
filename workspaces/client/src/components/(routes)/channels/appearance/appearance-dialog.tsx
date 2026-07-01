"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { Check, Languages, Palette, Camera, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getCookie } from "cookies-next";
import { useTranslation, changeLanguage } from "@/hooks/useTranslation";
import { defaultLocale } from "@/lib/translation";
import { useGlobalContext } from "@/context/GlobalContext";
import { getCurrentAccountToken } from "@/lib/utils";
import { baseUrls } from "@/lib/constants";

interface AppearanceDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const THEMES = [
  { value: "light", label: "Light", swatch: "bg-white border-zinc-300" },
  { value: "dark", label: "Dark", swatch: "bg-zinc-900 border-zinc-700" },
  { value: "pink", label: "Pink", swatch: "bg-pink-200 border-pink-400" },
];

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "tr", label: "Turkish" },
];

export default function AppearanceDialog({
  isOpen,
  onClose,
}: AppearanceDialogProps) {
  const { theme, setTheme } = useTheme();
  const translation = useTranslation();
  const { currentUser, currentServer, reloadServerList } = useGlobalContext();
  const [lang, setLang] = useState<string>(defaultLocale);

  // Local preview of the avatar so it updates instantly after upload.
  const [avatar, setAvatar] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const choice = getCookie("languagePreference");
    if (choice) setLang(choice as string);
    setAvatar(currentUser?.user?.photo_url || "");
  }, [isOpen, currentUser]);

  const selectLanguage = (value: string) => {
    setLang(value);
    changeLanguage(value);
  };

  // Upload a new profile photo via the update-user endpoint (multipart).
  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;
    const authId = getCurrentAccountToken(currentServer);
    if (!authId) return;

    // Instant local preview.
    setAvatar(URL.createObjectURL(file));
    setUploading(true);
    try {
      const body = new FormData();
      body.append("id", authId);
      body.append("photo", file);
      await fetch(`${baseUrls.API}/api/user-management/update-user`, {
        method: "PUT",
        body,
      });
      // Refresh so the new photo_url propagates everywhere.
      await reloadServerList();
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{translation("Profile & Appearance")}</DialogTitle>
          <DialogDescription>
            {translation("Change your photo, theme and language.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2">
          {/* Profile photo */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Camera size={16} />
              <span>{translation("Profile photo")}</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Avatar className="size-16">
                  <AvatarImage src={avatar} alt={currentUser?.user?.username} />
                  <AvatarFallback className="text-xl">
                    {currentUser?.user?.username?.charAt(0) ?? "?"}
                  </AvatarFallback>
                </Avatar>
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
                    <Loader2 className="size-5 animate-spin text-white" />
                  </div>
                )}
              </div>
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhoto}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary"
                >
                  {translation("Change photo")}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Palette size={16} />
              <span>{translation("Theme")}</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {THEMES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTheme(t.value)}
                  className={`relative flex flex-col items-center gap-2 rounded-lg border p-3 transition-colors hover:bg-secondary ${
                    theme === t.value ? "border-primary" : "border-border"
                  }`}
                >
                  <span
                    className={`h-8 w-8 rounded-full border ${t.swatch}`}
                  />
                  <span className="text-xs">{translation(t.label)}</span>
                  {theme === t.value && (
                    <Check
                      size={14}
                      className="absolute right-1.5 top-1.5 text-primary"
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Languages size={16} />
              <span>{translation("Language")}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {LANGUAGES.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => selectLanguage(l.value)}
                  className={`relative flex items-center justify-center rounded-lg border px-3 py-2.5 text-sm transition-colors hover:bg-secondary ${
                    lang === l.value ? "border-primary" : "border-border"
                  }`}
                >
                  {translation(l.label)}
                  {lang === l.value && (
                    <Check
                      size={14}
                      className="absolute right-2 top-2 text-primary"
                    />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
