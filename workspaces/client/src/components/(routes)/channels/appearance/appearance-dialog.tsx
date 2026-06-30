"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Check, Languages, Palette } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getCookie } from "cookies-next";
import { useTranslation, changeLanguage } from "@/hooks/useTranslation";
import { defaultLocale } from "@/lib/translation";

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
  const [lang, setLang] = useState<string>(defaultLocale);

  useEffect(() => {
    const choice = getCookie("languagePreference");
    if (choice) setLang(choice as string);
  }, [isOpen]);

  const selectLanguage = (value: string) => {
    setLang(value);
    changeLanguage(value);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{translation("Appearance")}</DialogTitle>
          <DialogDescription>
            {translation("Customize the theme and language.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2">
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
