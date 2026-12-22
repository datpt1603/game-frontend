"use client";
import { useState } from "react";
import MobileGuard from "@/components/guards/MobileGuard";
import JoinChannelGate from "@/components/guards/JoinChannelGate";
import GameHeader from "@/components/layout/GameHeader";
import BottomNav from "@/components/layout/BottomNav";
import Toast from "@/components/layout/Toast";
import FarmTab from "@/components/tabs/FarmTab";
import ShopTab from "@/components/tabs/ShopTab";
import TasksTab from "@/components/tabs/TasksTab";
import FriendsTab from "@/components/tabs/FriendsTab";
import WithdrawTab from "@/components/tabs/WithdrawTab";
import { useGameSession } from "@/hooks/useGameSession";
import { useToast } from "@/hooks/useToast";
import { DEFAULT_THEME } from "@/constants/banks";
import { UI_ICONS } from "@/lib/gameIcons";
const TAB_COMPONENTS = {
  farm: FarmTab,
  shop: ShopTab,
  tasks: TasksTab,
  friends: FriendsTab,
  withdraw: WithdrawTab,
};
function GameApp() {
  const { session, loading, error, refreshSession, retryChannels } =
    useGameSession();
  const { toast, notify } = useToast();
  const [activeTab, setActiveTab] = useState("farm");
  if (loading) {
    return (
      <div className="screen-center" role="status">
        <span className="loading-spinner" />
        <p>Đang tải trò chơi...</p>
      </div>
    );
  }
  if (error || !session) {
    return (
      <div className="screen-center">
        <div className="panel max-w-sm text-center">
          <span className="mb-3 flex justify-center" aria-hidden="true">
            <UI_ICONS.error size={32} />
          </span>
          <h1 className="text-xl font-bold">Không thể tải trò chơi</h1>
          <p className="muted mt-2">{error || "Vui lòng thử lại sau."}</p>
          <button className="button-primary mt-5 w-full" onClick={refreshSession}>
            Thử lại
          </button>
        </div>
      </div>
    );
  }
  if (!session.channelsJoined) {
    return (
      <JoinChannelGate
        channels={session.channels || []}
        onCheckAgain={retryChannels}
      />
    );
  }
  const ActiveTab = TAB_COMPONENTS[activeTab] || FarmTab;
  const theme = session.game.theme || {};
  const themeStyle = {
    "--game-primary": theme.primary || DEFAULT_THEME.primary,
    "--game-secondary": theme.secondary || DEFAULT_THEME.secondary,
    "--game-background": theme.background || DEFAULT_THEME.background,
    "--game-surface": theme.surface || DEFAULT_THEME.surface,
    "--game-text": theme.text || DEFAULT_THEME.text,
  };
  return (
    <div className="app-shell" style={themeStyle}>
      <Toast toast={toast} />
      <GameHeader session={session} />
      <main className="app-content">
        <ActiveTab
          session={session}
          notify={notify}
          refreshSession={refreshSession}
        />
      </main>
      <BottomNav activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
}
export default function Home() {
  return (
    <MobileGuard>
      <GameApp />
    </MobileGuard>
  );
}
