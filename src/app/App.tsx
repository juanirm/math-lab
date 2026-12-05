import { Component, useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KidHome } from '../features/profiles/KidHome';
import { PicturePasswordUnlock } from '../features/profiles/PicturePasswordUnlock';
import { ProfilePicker } from '../features/profiles/ProfilePicker';
import { ParentDashboard } from '../features/parent/ParentDashboard';
import { ParentGate } from '../features/parent/ParentGate';
import { ProfileForm } from '../features/parent/ProfileForm';
import { VisualsGallery } from '../visuals/VisualsGallery';
import { setLocale } from '../i18n';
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

  // Leaving the parent area always locks it again.
  useEffect(() => {
    if (!inParent && parentUnlocked) lockParent();
  }, [inParent, parentUnlocked, lockParent]);

  if (inParent) {
    if (!parentUnlocked) return <ParentGate />;
    const edit = matchRoute('/parent/profile/:id', path);
    if (edit) return <ProfileForm key={edit.id} id={edit.id!} />;
    return <ParentDashboard />;
  }

  if (path === '/dev/visuals') return <VisualsGallery />;

  const unlock = matchRoute('/unlock/:id', path);
  if (unlock) return <PicturePasswordUnlock profileId={unlock.id!} />;

  const play = matchRoute('/play/:id', path);
  if (play) {
    if (play.id !== activeProfileId) return <Redirect to="/" />;
    return <KidHome />;
  }

  return <ProfilePicker />;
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
