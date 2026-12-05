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
      <Button variant="primary" onClick={() => void updateServiceWorker(true)}>
        {t('update.reload')}
      </Button>
    </div>
  );
}
