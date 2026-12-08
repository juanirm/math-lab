import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import { ExportCard } from './ExportCard';
import {
  backupFileName,
  BackupError,
  exportAll,
  getAuthor,
  getKidSettings,
  getReader,
  importAll,
  LOCALES,
  parseBackup,
  type KidSettings,
} from '../../storage';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { Segmented } from '../../ui/Segmented';
import { Toggle } from '../../ui/Toggle';
import { FLAGS } from '../../ui/flags';
import { speak, speechStatus } from '../../juice/speech';
import { HomeworkCard } from '../homework/HomeworkCard';
import { RewardsCard } from '../rewards/RewardsCard';

export function ParentDashboard() {
  const { t } = useTranslation('parent');
  const lock = useApp((s) => s.lockParent);
  return (
    <Screen
      title={t('title')}
      onBack={() => {
        lock();
        navigate('/');
      }}
    >
      <GuideCard />
      <ProfilesCard />
      <FamilyCard />
      <HomeworkCard />
      <RewardsCard />
      <DeviceCard />
      <ExportCard />
      <BackupCard />
    </Screen>
  );
}

function GuideCard() {
  const { t } = useTranslation('guide');
  return (
    <section className="card guide-card">
      <div>
        <h2>📖 {t('open')}</h2>
        <p className="muted">{t('openHint')}</p>
      </div>
      <Button icon="📖" onClick={() => navigate('/parent/guide')}>
        {t('read')}
      </Button>
    </section>
  );
}

function ProfilesCard() {
  const { t } = useTranslation(['parent', 'homework']);
  const profiles = useApp((s) => s.profiles);
  const [kidSettings, setKidSettings] = useState<Record<string, KidSettings>>({});

  useEffect(() => {
    void Promise.all(profiles.map((p) => getKidSettings(p.id))).then((all) =>
      setKidSettings(Object.fromEntries(all.map((s) => [s.profileId, s]))),
    );
  }, [profiles]);

  return (
    <section className="card">
      <h2 className="card__title">{t('profiles.title')}</h2>
      <ul className="plist">
        {profiles.map((p) => {
          const s = kidSettings[p.id];
          return (
            <li key={p.id} className="plist__row plist__row--wrap">
              <Avatar avatar={p.avatar} size={64} />
              <div className="plist__info">
                <strong>{p.nickname}</strong>
                {s && (
                  <span className="muted">
                    {t('profiles.minutes', { count: s.dailyMinutes })} ·{' '}
                    {t(`profiles.${s.playDays}`)} · {t(`languages.${p.locale}`)}
                    {p.picturePassword ? ' · 🔒' : ''}
                  </span>
                )}
              </div>
              <div className="row">
                <Button icon="📊" onClick={() => navigate(`/parent/report/${p.id}`)}>
                  {t('homework:report.open')}
                </Button>
                <Button icon="✏️" onClick={() => navigate(`/parent/profile/${p.id}`)}>
                  {t('profiles.edit')}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Button variant="primary" icon="＋" onClick={() => navigate('/parent/profile/new')}>
        {t('profiles.add')}
      </Button>
    </section>
  );
}

function DeviceCard() {
  const { t } = useTranslation('parent');
  const device = useApp((s) => s.device);
  const persisted = useApp((s) => s.persisted);
  const update = useApp((s) => s.updateDevice);
  if (!device) return null;

  return (
    <section className="card">
      <h2 className="card__title">{t('device.title')}</h2>
      <Segmented
        label={t('device.language')}
        value={device.locale}
        options={LOCALES.map((l) => ({ value: l, label: `${FLAGS[l]} ${t(`languages.${l}`)}` }))}
        onChange={(locale) => void update({ locale })}
      />
      <Segmented
        label={t('device.theme')}
        value={device.theme}
        options={[
          { value: 'system', label: t('device.themeSystem') },
          { value: 'light', label: t('device.themeLight') },
          { value: 'dark', label: t('device.themeDark') },
        ]}
        onChange={(theme) => void update({ theme })}
      />
      <Segmented
        label={t('device.reduceMotion')}
        value={device.reduceMotion}
        options={[
          { value: 'system', label: t('device.reduceMotionSystem') },
          { value: 'on', label: t('device.reduceMotionOn') },
        ]}
        onChange={(reduceMotion) => void update({ reduceMotion })}
      />
      <Toggle
        label={t('device.sound')}
        checked={device.sound}
        onChange={(sound) => void update({ sound })}
      />
      <Toggle
        label={t('device.speech')}
        checked={device.speech}
        onChange={(speech) => void update({ speech })}
      />
      <VoiceTest locale={device.locale} />
      <p className="muted">
        {t('device.storage')}:{' '}
        {persisted ? `✓ ${t('device.storagePersisted')}` : `⚠ ${t('device.storageNotPersisted')}`}
      </p>
    </section>
  );
}

/** Speaks a test sentence and says which voice the device has (or why it is silent). */
function VoiceTest({ locale }: { locale: string }) {
  const { t } = useTranslation('parent');
  const [status, setStatus] = useState<string | null>(null);
  const run = async () => {
    setStatus(null);
    await speak(t('device.testSentence'), locale);
    const s = speechStatus(locale);
    setStatus(
      !s.supported
        ? t('device.voiceUnsupported')
        : !s.enabled
          ? t('device.voiceOff')
          : !s.voice
            ? t('device.voiceNone', { count: s.voices })
            : s.lastError
              ? `${t('device.voiceOk', { voice: s.voice, count: s.voices })} · ${t('device.voiceError', { error: s.lastError })}`
              : !s.started
                ? `${t('device.voiceOk', { voice: s.voice, count: s.voices })} · ${t('device.voiceSilent')}`
                : t('device.voiceOk', { voice: s.voice, count: s.voices }),
    );
  };
  return (
    <div className="voicetest">
      <Button icon="🔊" onClick={() => void run()}>
        {t('device.testVoice')}
      </Button>
      {status && (
        <p className="muted" role="status">
          {status}
        </p>
      )}
    </div>
  );
}

const day = (iso: string, locale: string) =>
  new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short' });

/** The family setup (FAMILY-SYNC): what this device is, and a way in. */
function FamilyCard() {
  const { t, i18n } = useTranslation('parent');
  const [line, setLine] = useState<string | null>(null);
  useEffect(() => {
    void Promise.all([getAuthor(), getReader()]).then(([a, r]) =>
      setLine(
        a?.publishedAt
          ? t('family.cardAuthor', { date: day(a.publishedAt, i18n.language) })
          : r?.issuedAt
            ? t('family.cardReader', { date: day(r.issuedAt, i18n.language) })
            : t('family.card'),
      ),
    );
  }, [t, i18n.language]);
  return (
    <section className="card guide-card">
      <div>
        <h2>🔗 {t('family.title')}</h2>
        <p className="muted">{line}</p>
      </div>
      <Button onClick={() => navigate('/parent/family')}>{t('family.cardOpen')}</Button>
    </section>
  );
}

function BackupCard() {
  const { t } = useTranslation('parent');
  const load = useApp((s) => s.load);
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const download = async () => {
    const blob = new Blob([JSON.stringify(await exportAll(), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const restore = async (file: File) => {
    setMessage(undefined);
    try {
      const backup = parseBackup(await file.text());
      if (!window.confirm(t('backup.importConfirm'))) return;
      await importAll(backup);
      await load();
      setMessage({ ok: true, text: t('backup.imported') });
    } catch (e) {
      const reason = e instanceof BackupError ? e.reason : 'invalid';
      setMessage({ ok: false, text: t(`backup.errors.${reason}`) });
    }
  };

  return (
    <section className="card">
      <h2 className="card__title">{t('backup.title')}</h2>
      <p className="muted">{t('backup.hint')}</p>
      <div className="row">
        <Button variant="primary" icon="⬇" onClick={() => void download()}>
          {t('backup.export')}
        </Button>
        <Button icon="⬆" onClick={() => fileInput.current?.click()}>
          {t('backup.import')}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void restore(file);
          }}
        />
      </div>
      {message && (
        <p role="status" className={message.ok ? 'msg msg--ok' : 'msg msg--warn'}>
          {message.ok ? '✓ ' : '⚠ '}
          {message.text}
        </p>
      )}
    </section>
  );
}
