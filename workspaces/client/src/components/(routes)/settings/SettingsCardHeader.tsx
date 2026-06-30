"use client";

import { FC, ReactNode } from "react";
import {
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface SettingsCardHeaderProps {
  /** lucide icon element, e.g. <Server size={18} /> */
  icon: ReactNode;
  title: string;
  description?: string;
}

/**
 * Shared settings card header with a primary-colored icon badge, so the
 * dashboard cards share a consistent, lively look instead of plain text.
 */
export const SettingsCardHeader: FC<SettingsCardHeaderProps> = ({
  icon,
  title,
  description,
}) => {
  return (
    <CardHeader>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/20">
          {icon}
        </span>
        <div className="space-y-1">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
      </div>
    </CardHeader>
  );
};
