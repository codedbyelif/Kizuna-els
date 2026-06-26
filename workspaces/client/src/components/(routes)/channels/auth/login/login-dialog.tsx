import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTechnicalSettings } from "@/hooks/useTechnicalDetails";
import { loginDialog } from "@shared/types";
import { useTranslation } from "@/hooks/useTranslation";
import { LoginForm } from "@/components/(routes)/channels/auth/login/login-form";
import { SignupForm } from "@/components/(routes)/channels/auth/login/signup-form";
import { useState } from "react";

export default function LoginDialog({ onClose, isOpen }: loginDialog) {
  const { settings } = useTechnicalSettings();
  const translation = useTranslation();
  const [mode, setMode] = useState<"login" | "signup">("login");

  if (!settings) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "login" ? translation("Login") : translation("Sign up")}
          </DialogTitle>
          <div className="flex flex-col gap-4 p-6 md:p-10">
            <div className="flex flex-1 items-center justify-center">
              <div className="w-full max-w-md">
                {mode === "login" ? (
                  <LoginForm
                    authConfig={settings.technical_details.login_methods}
                    onClose={onClose}
                    onSwitchToSignup={() => setMode("signup")}
                  />
                ) : (
                  <SignupForm
                    authConfig={settings.technical_details.login_methods}
                    onClose={onClose}
                    onSwitchToLogin={() => setMode("login")}
                  />
                )}
              </div>
            </div>
          </div>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}
