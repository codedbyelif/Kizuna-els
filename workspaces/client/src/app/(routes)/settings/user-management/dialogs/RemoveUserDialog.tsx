"use client";

import { FC } from "react";
import { UserX, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { User } from "@shared/types";
import { useTranslation } from "@/hooks/useTranslation";

interface RemoveUserDialogProps {
  user: User | null;
  isRemoving: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Styled confirmation dialog for removing a user from the server (replaces the
 * native window.confirm).
 */
const RemoveUserDialog: FC<RemoveUserDialogProps> = ({
  user,
  isRemoving,
  onConfirm,
  onClose,
}) => {
  const translation = useTranslation();

  return (
    <Dialog open={!!user} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <UserX size={22} />
          </div>
          <DialogTitle>{translation("Remove User")}</DialogTitle>
          <DialogDescription>
            {translation("Are you sure you want to remove")}{" "}
            <span className="font-semibold text-foreground">
              {user?.username || translation("this user")}
            </span>{" "}
            {translation(
              "from the server? Their messages will also be deleted. This cannot be undone.",
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={onClose} disabled={isRemoving}>
            {translation("Cancel")}
          </Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={isRemoving}
          >
            {isRemoving ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <UserX className="mr-2 size-4" />
            )}
            {translation("Remove User")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RemoveUserDialog;
