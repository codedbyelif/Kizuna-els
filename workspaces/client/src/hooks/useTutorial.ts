"use client";

import { useMemo } from "react";
import { useGlobalContext } from "@/context/GlobalContext";
import { apiHandler } from "@/lib/handlers/api";
import { Server } from "@/lib/types";

export type TutorialStepKey =
  | "name_server"
  | "add_rule"
  | "create_channel"
  | "create_role";

export interface TutorialStep {
  key: TutorialStepKey;
  /** i18n key for the title */
  title: string;
  /** i18n key for the short hint shown in the coachmark (navigation phase) */
  hint: string;
  /** i18n key for the hint shown once the real control is spotlighted */
  completeHint: string;
  /** gamification points */
  points: number;
  /** route the action button sends the admin to */
  path: string;
  /**
   * data-tutorial attribute value(s) of the UI element to spotlight, in
   * priority order. The coachmark highlights the first one present in the DOM,
   * so a step can point at a sidebar element on /channels and at the real form
   * control once the admin is on the settings page.
   */
  target: string[];
  /**
   * The target that represents the actual control completing this step (the
   * settings form/button). When this one is on screen, the coachmark shows a
   * "Done" button instead of a "Go to …" navigation button.
   */
  completeTarget: string;
  /** i18n key for the primary action button label (navigation) */
  cta: string;
  /** whether this step is already finished */
  done: boolean;
}

/**
 * Drives the gamified new-server tutorial. A step counts as done when either
 * it can be auto-detected from the current server state (e.g. an extra channel
 * exists) or it was explicitly persisted to server_details.onboarding_steps.
 */
export function useTutorial() {
  const { currentServer, currentUser, reloadServerList } = useGlobalContext();

  const persisted: Record<string, boolean> = useMemo(
    () => (currentServer?.onboarding_steps as Record<string, boolean>) || {},
    [currentServer],
  );

  // Only the first admin (can manage channels or the server) should ever see
  // this, and only while the server hasn't finished onboarding.
  const isAdmin = !!(
    currentUser?.role.permissions.manage_channel ||
    currentUser?.role.permissions.manage_server ||
    currentUser?.role.permissions.manage_roles
  );

  // Completion is driven purely by the persisted flags so the tutorial always
  // walks the admin through every step, regardless of what already exists on
  // the server. A step is marked done only when the admin completes it here.
  const steps: TutorialStep[] = useMemo(() => {
    return [
      {
        key: "name_server",
        title: "Name your server",
        hint: "Click your server here to open settings and give it a name and icon.",
        completeHint: "Type your server's name in the highlighted field.",
        points: 10,
        path: "/settings/server-management",
        target: ["name_server_input"],
        completeTarget: "name_server_input",
        cta: "Go to server settings",
        done: !!persisted.name_server,
      },
      {
        key: "add_rule",
        title: "Add your first rule",
        hint: "Open the rules channel from the sidebar.",
        completeHint: "Type your community's first rule here and send it.",
        points: 20,
        path: "/channels",
        target: ["rule_input", "add_rule"],
        completeTarget: "rule_input",
        cta: "Got it",
        done: !!persisted.add_rule,
      },
      {
        key: "create_channel",
        title: "Open a new channel",
        hint: "Open this menu and go to settings to create a new channel.",
        completeHint: "Click here to create your new channel.",
        points: 15,
        path: "/settings/channels",
        target: ["create_channel_dialog", "create_channel"],
        completeTarget: "create_channel",
        cta: "Go to channels",
        done: !!persisted.create_channel,
      },
      {
        key: "create_role",
        title: "Create a role",
        hint: "From settings you can create a role to assign to your members.",
        completeHint: "Click here to create your new role.",
        points: 25,
        path: "/settings/roles",
        target: ["create_role_dialog", "create_role"],
        completeTarget: "create_role",
        cta: "Go to roles",
        done: !!persisted.create_role,
      },
    ];
  }, [persisted]);

  const completedCount = steps.filter((s) => s.done).length;
  const totalCount = steps.length;
  const allDone = completedCount === totalCount;
  const earnedPoints = steps
    .filter((s) => s.done)
    .reduce((sum, s) => sum + s.points, 0);
  const totalPoints = steps.reduce((sum, s) => sum + s.points, 0);

  // Whether the tutorial should be shown at all.
  const active =
    isAdmin &&
    !!currentServer &&
    currentServer.onboarding_completed === false;

  const apiBase = (server: Server) =>
    `http://${server.technical_details.ipAddress}:${server.technical_details.port}`;

  /** Persist a single completed step to the server. */
  const markStep = async (key: TutorialStepKey) => {
    if (!currentServer) return;
    await apiHandler(
      `${apiBase(currentServer)}/api/server-management/update-onboarding`,
      { step: key },
      "PUT",
    );
    await reloadServerList();
  };

  /** Mark the whole tutorial as finished/dismissed. */
  const finish = async () => {
    if (!currentServer) return;
    await apiHandler(
      `${apiBase(currentServer)}/api/server-management/update-onboarding`,
      { completed: true },
      "PUT",
    );
    await reloadServerList();
  };

  return {
    active,
    steps,
    completedCount,
    totalCount,
    allDone,
    earnedPoints,
    totalPoints,
    markStep,
    finish,
  };
}
