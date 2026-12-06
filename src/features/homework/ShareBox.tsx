import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../ui/Button';
import { QrCode } from '../../ui/QrCode';

/** A link to pass on: QR code for the tablet's camera, copy, and the phone's share sheet. */
export function ShareBox({ url, intro, title }: { url: string; intro: string; title: string }) {
  const { t } = useTranslation('homework');
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  return (
    <div className="share">
      <p>{intro}</p>
      <QrCode text={url} label={t('share.qr')} />
      <div className="row row--center">
        <Button
          icon={copied ? '✓' : '📋'}
          onClick={() =>
            void navigator.clipboard?.writeText(url).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          {copied ? t('share.copied') : t('share.copy')}
        </Button>
        {canShare && (
          <Button
            variant="primary"
            icon="📤"
            onClick={() => void navigator.share({ title, url }).catch(() => undefined)}
          >
            {t('share.send')}
          </Button>
        )}
      </div>
    </div>
  );
}
