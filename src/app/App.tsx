import { Component, useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IslandScreen } from '../features/adventure/IslandScreen';
import { WorldMap } from '../features/adventure/WorldMap';
import { PlaySession } from '../features/play/PlaySession';
import { TimeProvider } from '../features/play/time';
import { HardPractice } from '../features/explore/HardPractice';
import { Placement } from '../features/placement/Placement';
import { Lab } from '../features/lab/Lab';
import { Builder } from '../features/homework/Builder';
import { HomeworkPlayer } from '../features/homework/HomeworkPlayer';
import { ImportHomework, ImportResult } from '../features/homework/ImportLink';
import { ResultView } from '../features/homework/ResultView';
import { Report } from '../features/report/Report';
import { RewardShop } from '../features/rewards/RewardShop';
import { AlbumScreen } from '../features/collection/AlbumScreen';
import { BossBattle } from '../features/collection/BossBattle';
import { HomeScreen } from '../features/collection/HomeScreen';
import { QuestsScreen } from '../features/collection/QuestsScreen';
import { ShopScreen } from '../features/collection/ShopScreen';
import { GAME_IDS, type GameId } from '../games/types';
import { PicturePasswordUnlock } from '../features/profiles/PicturePasswordUnlock';
import { ProfilePicker } from '../features/profiles/ProfilePicker';
import { ParentGuide } from '../features/parent/ParentGuide';
import { ParentDashboard } from '../features/parent/ParentDashboard';
import { FamilyScreen } from '../features/parent/FamilyScreen';
import { useFamilyCheck } from '../family/useFamilyCheck';
import { ParentGate } from '../features/parent/ParentGate';
import { ProfileForm } from '../features/parent/ProfileForm';
import { VisualsGallery } from '../visuals/VisualsGallery';
import { setLocale } from '../i18n';
import { setSoundEnabled } from '../juice/sound';
import { setSpeechEnabled } from '../juice/speech';
import { Button } from '../ui/Button';
import { UpdatePrompt } from './UpdatePrompt';
import { matchRoute, navigate, useRoute } from './router';
import { useActiveProfile, useApp } from './store';

export function App() {
  const ready = useApp((s) => s.ready);
  const load = useApp((s) => s.load);
  useEffect(() => {
    void load();
  }, [load]);
  useDeviceAppearance();
  if (!ready) return null;
  return (
    <ErrorBoundary>
      <Routes />
      <UpdatePrompt />
    </ErrorBoundary>
  );
}

function Routes() {
  const path = useRoute();
  const parentUnlocked = useApp((s) => s.parentUnlocked);
  const lockParent = useApp((s) => s.lockParent);
  const activeProfileId = useApp((s) => s.activeProfileId);
  const inParent = path.startsWith('/parent');
  useFamilyCheck(path);

  // Leaving the parent area always locks it again.
  useEffect(() => {
    if (!inParent && parentUnlocked) lockParent();
  }, [inParent, parentUnlocked, lockParent]);

  if (inParent) {
    if (!parentUnlocked) return <ParentGate />;
    const edit = matchRoute('/parent/profile/:id', path);
    if (edit) return <ProfileForm key={edit.id} id={edit.id!} />;
    const hw = matchRoute('/parent/homework/:id', path);
    if (hw) return <Builder key={hw.id} id={hw.id === 'new' ? null : hw.id!} />;
    const result = matchRoute('/parent/results/:id', path);
    if (result) return <ResultView key={result.id} id={result.id!} />;
    const report = matchRoute('/parent/report/:id', path);
    if (report) return <Report key={report.id} profileId={report.id!} />;
    if (path === '/parent/guide') return <ParentGuide />;
    if (path === '/parent/family') return <FamilyScreen />;
    return <ParentDashboard />;
  }

  if (path === '/dev/visuals') return <VisualsGallery />;

  // Links from another device (ARCHITECTURE §5.2–5.3).
  const hwLink = matchRoute('/hw/:code', path);
  if (hwLink) return <ImportHomework code={hwLink.code!} />;
  const resultLink = matchRoute('/results/:code', path);
  if (resultLink) return <ImportResult code={resultLink.code!} />;

  const unlock = matchRoute('/unlock/:id', path);
  if (unlock) return <PicturePasswordUnlock profileId={unlock.id!} />;

  const kidId = path.match(/^\/play\/([^/]+)/)?.[1];
  if (kidId) {
    if (decodeURIComponent(kidId) !== activeProfileId) return <Redirect to="/" />;
    // Homework doesn't use up play time and works on rest days (GAMIFICATION §6).
    const homework = !!matchRoute('/play/:id/hw/:hw', path);
    return (
      <TimeProvider profileId={activeProfileId} counting={!homework}>
        {kidRoute(path)}
      </TimeProvider>
    );
  }

  return <ProfilePicker />;
}

function kidRoute(path: string) {
  const island = matchRoute('/play/:id/island/:island', path);
  if (island) return <IslandScreen islandId={island.island!} />;
  const game = matchRoute('/play/:id/game/:game/:level', path);
  if (game && GAME_IDS.includes(game.game as GameId)) {
    return <PlaySession key={path} gameId={game.game as GameId} levelId={game.level!} />;
  }
  if (matchRoute('/play/:id/hard', path)) return <HardPractice key={path} />;
  if (matchRoute('/play/:id/placement', path)) return <Placement />;
  if (matchRoute('/play/:id/lab', path)) return <Lab />;
  if (matchRoute('/play/:id/rewards', path)) return <RewardShop />;
  if (matchRoute('/play/:id/quests', path)) return <QuestsScreen />;
  if (matchRoute('/play/:id/album', path)) return <AlbumScreen />;
  if (matchRoute('/play/:id/home', path)) return <HomeScreen />;
  if (matchRoute('/play/:id/shop', path)) return <ShopScreen />;
  const boss = matchRoute('/play/:id/boss/:island', path);
  if (boss) return <BossBattle key={path} islandId={boss.island!} />;
  const hw = matchRoute('/play/:id/hw/:hw', path);
  if (hw) return <HomeworkPlayer key={hw.hw} assignmentId={hw.hw!} />;
  return <WorldMap />;
}

function Redirect({ to }: { to: string }) {
  useEffect(() => navigate(to, { replace: true }), [to]);
  return null;
}

/** Applies theme, reduced motion and language to <html>. */
function useDeviceAppearance() {
  const device = useApp((s) => s.device);
  const profile = useActiveProfile();
  const path = useRoute();
  useEffect(() => {
    if (!device) return;
    const root = document.documentElement;
    if (device.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = device.theme;
    setSoundEnabled(device.sound);
    setSpeechEnabled(device.speech);
    if (device.reduceMotion === 'on') root.dataset.motion = 'reduce';
    else delete root.dataset.motion;
    // Kid screens speak the kid's language; everything else uses the tablet's.
    const kidScreen = path.startsWith('/play/') && profile;
    setLocale(kidScreen ? profile.locale : device.locale);
  }, [device, profile, path]);
}

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    console.error(error);
  }
  override render() {
    return this.state.failed ? <ErrorScreen /> : this.props.children;
  }
}

function ErrorScreen() {
  const { t } = useTranslation();
  return (
    <div className="screen" style={{ justifyContent: 'center', alignItems: 'center', gap: 24 }}>
      <span style={{ fontSize: 96 }} aria-hidden="true">
        🛠️
      </span>
      <h1>{t('error.title')}</h1>
      <Button
        variant="primary"
        size="lg"
        onClick={() => {
          window.location.hash = '/';
          window.location.reload();
        }}
      >
        {t('error.retry')}
      </Button>
    </div>
  );
}
