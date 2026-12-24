import React, { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { useApp } from './context/AppContext';
import { AmbientAudio } from './components/AmbientAudio';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { AmbientParticles } from './components/AmbientParticles';
import { AuthOnboarding } from './components/AuthOnboarding';
import { ErrorPopupHost } from './components/ErrorPopupHost';
import { NavigationShell } from './components/NavigationShell';
import { PasswordRecoveryView } from './components/PasswordRecoveryView';
import { FeedbackModal } from './components/modals/FeedbackModal';
import { LiveClassroomOverlay } from './components/modals/LiveClassroomOverlay';
import { DiscoverView } from './views/DiscoverView';
import { MessagesView } from './views/MessagesView';
import { NotFoundView } from './views/NotFoundView';
import { ProfileWalletView } from './views/ProfileWalletView';
import { ScheduleClassroomView } from './views/ScheduleClassroomView';
import type { NavTab } from './types/database';

const VALID_ROOT_PATHS = new Set(['/', '/index.html']);
const VALID_TABS = new Set<NavTab>([
  'discover',
  'schedule',
  'messages',
  'profile',
]);

function readRouteState(): { isNotFound: boolean; path: string; tab?: NavTab } {
  const path = window.location.pathname || '/';
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab') as NavTab | null;

  if (!VALID_ROOT_PATHS.has(path)) {
    return { isNotFound: true, path };
  }
  if (rawTab && !VALID_TABS.has(rawTab)) {
    return { isNotFound: true, path: `${path}${window.location.search}` };
  }
  return {
    isNotFound: false,
    path,
    tab: rawTab || undefined,
  };
}

export const App: React.FC = () => {
  const {
    loading,
    isAuthenticated,
    isPasswordRecovery,
    needsOnboarding,
    activeTab,
    setActiveTab,
  } = useApp();

  const [routeState, setRouteState] = useState(readRouteState);

  useEffect(() => {
    if (routeState.tab) {
      setActiveTab(routeState.tab);
    }
  }, [routeState.tab, setActiveTab]);

  useEffect(() => {
    const onPopState = () => {
      setRouteState(readRouteState());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToTab = useCallback(
    (tab: NavTab) => {
      const nextUrl = tab === 'discover' ? '/' : `/?tab=${tab}`;
      window.history.pushState({}, '', nextUrl);
      setRouteState({ isNotFound: false, path: '/', tab });
      setActiveTab(tab);
    },
    [setActiveTab]
  );

  return (
    <MotionConfig reducedMotion="user">
      <AmbientBackdrop />
      <AmbientParticles />
      <AmbientAudio />
      <ErrorPopupHost />

      {routeState.isNotFound ? (
        <NotFoundView
          attemptedPath={routeState.path}
          onNavigateDiscover={() => navigateToTab('discover')}
          onNavigateSchedule={() => navigateToTab('schedule')}
        />
      ) : loading ? (
        <div className="min-h-[100dvh] flex items-center justify-center p-4">
          <div className="liquid-glass rounded-3xl px-6 py-4 text-sm text-stone-300">
            Loading Skill Share...
          </div>
        </div>
      ) : isPasswordRecovery && isAuthenticated ? (
        <PasswordRecoveryView />
      ) : !isAuthenticated || needsOnboarding ? (
        <AuthOnboarding />
      ) : (
        <NavigationShell>
          {activeTab === 'discover' && <DiscoverView />}
          {activeTab === 'schedule' && <ScheduleClassroomView />}
          {activeTab === 'messages' && <MessagesView />}
          {activeTab === 'profile' && <ProfileWalletView />}
          <LiveClassroomOverlay />
          <FeedbackModal />
        </NavigationShell>
      )}
    </MotionConfig>
  );
};

export default App;
