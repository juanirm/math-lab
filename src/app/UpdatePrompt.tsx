import { useTranslation } from 'react-i18next';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useRoute } from './router';
import { Button } from '../ui/Button';

/**
 * "New version" toast. Updates wait for a tap (registerType: 'prompt') and only
 * show on the profile picker or in the parent area, never in the middle of a game.
 */
export function UpdatePrompt() {
  const { t } = useTranslation();
  const path = useRoute();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  const safeToShow = path === '/' || path.startsWith('/parent');
  if (!needRefresh || !safeToShow) return null;
  return (
    <div className="toast" role="status">
      <span>{t('update.available')}</span>
      <Button variant="primary" onClick={() => applyUpdate(updateServiceWorker)}>
        {t('update.reload')}
      </Button>
    </div>
  );
}

/**
 * Activates the waiting service worker and reloads. If no worker controls the
 * page yet (the very first visit), the takeover event never fires, so reload
 * directly after a short wait.
 */
function applyUpdate(updateServiceWorker: (reload?: boolean) => Promise<void>) {
  void updateServiceWorker(true);
  window.setTimeout(
    () => window.location.reload(),
    navigator.serviceWorker?.controller ? 3000 : 300,
  );
}
