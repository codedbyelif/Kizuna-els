import { Request, Response } from "express";
import { createSupabaseClient } from "../../../../shared/src/supabase/createClient";

/**
 * Persists progress of the gamified new-server tutorial.
 *
 * Body:
 *   - step:      string key of a tutorial step that was just completed (optional)
 *   - completed: boolean, when true marks the whole tutorial as finished/dismissed
 *
 * Marking a single step merges it into server_details.onboarding_steps as
 * { [step]: true }. Both fields can be sent together.
 */
export const updateOnboarding = async (req: Request, res: Response) => {
  // Client's apiHandler sends params as query string, so read from query
  // first and fall back to the JSON body for direct API callers.
  const rawStep = (req.query.step ?? req.body?.step) as string | undefined;
  const rawCompleted = req.query.completed ?? req.body?.completed;

  const step = rawStep;
  const completed =
    rawCompleted === undefined
      ? undefined
      : rawCompleted === true || rawCompleted === "true";

  const supabase = createSupabaseClient();

  const { data: serverData, error: fetchError } = await supabase
    .from("server_details")
    .select("id, onboarding_steps")
    .single();

  if (fetchError) {
    return res.status(400).json({ error: fetchError.message });
  }

  const updatePayload: {
    onboarding_steps?: Record<string, boolean>;
    onboarding_completed?: boolean;
  } = {};

  if (step) {
    const currentSteps =
      (serverData.onboarding_steps as Record<string, boolean>) || {};
    updatePayload.onboarding_steps = { ...currentSteps, [step]: true };
  }

  if (typeof completed === "boolean") {
    updatePayload.onboarding_completed = completed;
  }

  if (Object.keys(updatePayload).length === 0) {
    return res
      .status(400)
      .json({ error: "Provide a 'step' to complete or 'completed' flag." });
  }

  const { error: updateError } = await supabase
    .from("server_details")
    .update(updatePayload)
    .eq("id", serverData.id);

  if (updateError) {
    return res.status(400).json({ error: updateError.message });
  }

  return res.status(200).json({ msg: "Onboarding progress updated." });
};
