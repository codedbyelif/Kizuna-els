"use client";

import Header from "@/components/(routes)/channels/Header";
import MessageInput from "@/components/(routes)/channels/message/MessageInput";
import Messages from "@/components/(routes)/channels/message/Messages";
import Onboarding from "@/components/(routes)/channels/Onboarding";
import OnboardingTutorial from "@/components/(routes)/channels/tutorial/OnboardingTutorial";
import { IssuesView } from "@/components/(routes)/channels/issues/IssuesView";
import { ScreenShareStage } from "@/components/(routes)/channels/voice/ScreenShareStage";
import { useGlobalContext } from "@/context/GlobalContext";
import { getCurrentAccountToken } from "@/lib/utils";

export default function Page() {
  const { currentServer, currentUser, loading, showIssues, showScreenShare } =
    useGlobalContext();

  // Until the user has: a connected server + a login + a username, run the
  // multi-step onboarding (server → sign in → username) instead of the chat.
  if (!loading) {
    const loggedIn = currentServer ? !!getCurrentAccountToken(currentServer) : false;
    const hasUsername = !!currentUser?.user?.username;
    if (!currentServer || !loggedIn || !hasUsername) {
      return <Onboarding />;
    }
  }

  // The "Issues" sidebar tab swaps the main area for the issue board.
  if (showIssues) {
    return (
      <div className="absolute h-full w-full">
        <IssuesView />
      </div>
    );
  }

  // While connected to voice, the screen-share stage swaps in over chat.
  if (showScreenShare) {
    return (
      <div className="absolute h-full w-full">
        <ScreenShareStage />
      </div>
    );
  }

  return (
    <>
      <Header />
      <div className="absolute h-full w-full">
        <div className="flex flex-col justify-between h-full gap-4">
          <Messages />
        </div>
        <MessageInput />
      </div>
      <OnboardingTutorial />
    </>
  );
}
