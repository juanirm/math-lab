import { HELP_PERCENTILES, type BirthMonth, type HelpPercentile } from '../../core/helpTiming';
import type { SubtractionMethod } from '../../core/types';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import {
  createProfile,
  ANSWER_MODES,
  DAILY_MINUTES,
  HELP_DELAYS,
  DEFAULT_KID_SETTINGS,
  deleteProfile,
  getKidSettings,
  getProgress,
  saveProgress,
  getReader,
  hashSecret,
  LOCALES,
  managedProfiles,
  picturePasswordSecret,
  PLAY_DAYS,
  saveKidSettings,
  updateProfile,
  type AnswerMode,
  type DailyMinutes,
  type HelpDelay,
  type Locale,
  type PlayDays,
  type SecretHash,
} from '../../storage';
import { AVATAR_IDS, PICTURES, type PictureId } from '../../ui/art';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { Segmented } from '../../ui/Segmented';
import { Toggle } from '../../ui/Toggle';
import { FLAGS } from '../../ui/flags';
import { PictureGrid } from '../profiles/PictureGrid';

const MAX_NICKNAME = 20;
/** Birth years offered: kids from 4 to 14. */
const birthYears = (now: Date) => Array.from({ length: 11 }, (_, i) => now.getFullYear() - 4 - i);

/** Create (`id === 'new'`) or edit a kid profile and its limits. */
export function ProfileForm({ id }: { id: string }) {
  const { t, i18n } = useTranslation(['parent', 'common']);
  const isNew = id === 'new';
  const existing = useApp((s) => s.profiles.find((p) => p.id === id));
  const refresh = useApp((s) => s.refreshProfiles);

  const [nickname, setNickname] = useState(existing?.nickname ?? '');
  const [avatar, setAvatar] = useState(existing?.avatar ?? AVATAR_IDS[0]!);
  const [locale, setLocale] = useState<Locale>(existing?.locale ?? 'es-ES');
  const [dailyMinutes, setDailyMinutes] = useState<DailyMinutes>(DEFAULT_KID_SETTINGS.dailyMinutes);
  const [playDays, setPlayDays] = useState<PlayDays>(DEFAULT_KID_SETTINGS.playDays);
  const [helpDelay, setHelpDelay] = useState<HelpDelay>(DEFAULT_KID_SETTINGS.helpDelay);
  const [helpPercentile, setHelpPercentile] = useState<HelpPercentile>(
    DEFAULT_KID_SETTINGS.helpPercentile,
  );
  const [birthMonth, setBirthMonth] = useState<number | null>(null);
  const [birthYear, setBirthYear] = useState<number | null>(null);
  const [answerMode, setAnswerMode] = useState<AnswerMode>(DEFAULT_KID_SETTINGS.answerMode);
  const [subMethod, setSubMethod] = useState<SubtractionMethod>(
    DEFAULT_KID_SETTINGS.subtractionMethod,
  );
  const [password, setPassword] = useState<SecretHash | undefined>(existing?.picturePassword);
  const [newPictures, setNewPictures] = useState<PictureId[] | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState(false);
  const [allIslands, setAllIslands] = useState(false);
  const [redone, setRedone] = useState(false);
  // Settings that come from the family config are read-only here (FAMILY-SYNC §3).
  const [managed, setManaged] = useState(false);

  useEffect(() => {
    if (isNew) return;
    void getKidSettings(id).then((s) => {
      setDailyMinutes(s.dailyMinutes);
      setPlayDays(s.playDays);
      setHelpDelay(s.helpDelay);
      setHelpPercentile(s.helpPercentile);
      setBirthMonth(s.birth?.month ?? null);
      setBirthYear(s.birth?.year ?? null);
      setAnswerMode(s.answerMode);
      setSubMethod(s.subtractionMethod);
    });
    void getProgress(id).then((p) => setAllIslands(!!p.parentOpenedAll));
    void getReader().then((r) => setManaged(managedProfiles(r).has(id)));
  }, [id, isNew]);

  if (!isNew && !existing) {
    navigate('/parent', { replace: true });
    return null;
  }

  const back = () => navigate('/parent');

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const name = nickname.trim();
    if (!name) return setError(true);
    const picturePassword = newPictures
      ? await hashSecret(picturePasswordSecret(newPictures))
      : password;
    const fields = {
      nickname: name,
      avatar,
      locale,
      ...(picturePassword ? { picturePassword } : {}),
    };
    let profileId = id;
    if (existing) {
      const { picturePassword: _old, ...rest } = existing;
      await updateProfile({ ...rest, ...fields });
    } else {
      profileId = (await createProfile(fields)).id;
    }
    await saveKidSettings(profileId, {
      dailyMinutes,
      playDays,
      helpDelay,
      helpPercentile,
      // Both or nothing: a month without a year says nothing about age.
      birth:
        birthMonth && birthYear ? ({ year: birthYear, month: birthMonth } as BirthMonth) : null,
      answerMode,
      subtractionMethod: subMethod,
    });
    const progress = await getProgress(profileId);
    await saveProgress({
      ...progress,
      parentOpenedAll: allIslands,
      unlockedIslands: [],
    });
    await refresh();
    back();
  };

  const remove = async () => {
    if (!existing || !window.confirm(t('profiles.deleteConfirm', { name: existing.nickname })))
      return;
    await deleteProfile(existing.id);
    await refresh();
    back();
  };

  const hasPassword = !!newPictures || !!password;
  const monthName = (m: number) =>
    new Intl.DateTimeFormat(i18n.language, { month: 'long' }).format(new Date(2000, m - 1, 1));

  return (
    <Screen title={isNew ? t('profiles.new') : existing?.nickname} onBack={back}>
      <form className="card pform" onSubmit={(e) => void save(e)}>
        {managed && <p className="msg msg--ok">🔒 {t('family.managed')}</p>}
        <label className="field">
          <span className="field__label">{t('profiles.nickname')}</span>
          <input
            className="field__input"
            value={nickname}
            readOnly={managed}
            maxLength={MAX_NICKNAME}
            autoComplete="off"
            onChange={(e) => {
              setNickname(e.target.value);
              setError(false);
            }}
          />
          <span className="muted">{t('profiles.nicknameHint')}</span>
          {error && <span className="field__error">{t('profiles.nicknameRequired')}</span>}
        </label>

        <fieldset className="field" disabled={managed}>
          <legend className="field__label">{t('profiles.avatar')}</legend>
          <div className="pform__avatars" role="radiogroup">
            {AVATAR_IDS.map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={a === avatar}
                aria-label={t(`common:avatars.${a}`)}
                className="pform__avatar"
                onClick={() => setAvatar(a)}
              >
                <Avatar avatar={a} size={72} />
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="pform__managed" disabled={managed}>
          <Segmented
            label={t('profiles.language')}
            value={locale}
            options={LOCALES.map((l) => ({
              value: l,
              label: `${FLAGS[l]} ${t(`languages.${l}`)}`,
            }))}
            onChange={setLocale}
          />
          <Segmented
            label={t('profiles.dailyTime')}
            value={dailyMinutes}
            options={DAILY_MINUTES.map((m) => ({
              value: m,
              label: t('profiles.minutes', { count: m }),
            }))}
            onChange={setDailyMinutes}
          />
          <Segmented
            label={t('profiles.playDays')}
            value={playDays}
            options={PLAY_DAYS.map((d) => ({ value: d, label: t(`profiles.${d}`) }))}
            onChange={setPlayDays}
          />
        </fieldset>

        {/* Birth month stays on this device: never in the family config. */}
        <fieldset className="field">
          <legend className="field__label">{t('profiles.birth')}</legend>
          <div className="pform__birth">
            <select
              className="field__input"
              aria-label={t('profiles.birthMonth')}
              value={birthMonth ?? ''}
              onChange={(e) => setBirthMonth(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">{t('profiles.birthMonth')}</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {monthName(i + 1)}
                </option>
              ))}
            </select>
            <select
              className="field__input"
              aria-label={t('profiles.birthYear')}
              value={birthYear ?? ''}
              onChange={(e) => setBirthYear(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">{t('profiles.birthYear')}</option>
              {birthYears(new Date()).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <span className="muted">{t('profiles.birthHint')}</span>
        </fieldset>

        <fieldset className="pform__managed" disabled={managed}>
          <Segmented
            label={t('profiles.helpDelay')}
            value={helpDelay}
            options={HELP_DELAYS.map((d) => ({
              value: d,
              label:
                d === 'auto'
                  ? t('profiles.helpAuto')
                  : d === 'ask'
                    ? t('profiles.helpAsk')
                    : d === 0
                      ? t('profiles.helpNow')
                      : t('profiles.helpAfter', { s: d }),
            }))}
            onChange={setHelpDelay}
          />
          <p className="muted pform__hint">{t('profiles.helpDelayHint')}</p>
          {helpDelay === 'auto' && (
            <>
              <Segmented
                label={t('profiles.helpPercentile')}
                value={helpPercentile}
                options={HELP_PERCENTILES.map((p) => ({
                  value: p,
                  label: t(`profiles.helpP${p}`),
                }))}
                onChange={setHelpPercentile}
              />
              <p className="muted pform__hint">
                {t('profiles.helpPercentileHint', { p: helpPercentile })}
              </p>
            </>
          )}
          <p className="pform__local" role="note">
            {t('profiles.localOnly')}
          </p>
          <Segmented
            label={t('profiles.answerMode')}
            value={answerMode}
            options={ANSWER_MODES.map((m) => ({
              value: m,
              label: m === 'choices' ? t('profiles.answerChoices') : t('profiles.answerKeypad'),
            }))}
            onChange={setAnswerMode}
          />
          <Segmented
            label={t('profiles.subMethod')}
            value={subMethod}
            options={[
              { value: 'borrow' as const, label: t('profiles.subBorrow') },
              { value: 'equal' as const, label: t('profiles.subEqual') },
            ]}
            onChange={setSubMethod}
          />
          <p className="muted pform__hint">{t('profiles.subMethodHint')}</p>
        </fieldset>

        <div className="field">
          <Toggle label={t('profiles.unlockAll')} checked={allIslands} onChange={setAllIslands} />
          <span className="muted">{t('profiles.unlockAllHint')}</span>
          {existing && (
            <div className="row">
              <Button
                icon="🗺️"
                onClick={async () => {
                  const p = await getProgress(existing.id);
                  const { placement: _p, ...rest } = p;
                  await saveProgress({ ...rest, placementSkipped: false });
                  setRedone(true);
                }}
                disabled={redone}
              >
                {redone ? `✓ ${t('profiles.redoPlacementDone')}` : t('profiles.redoPlacement')}
              </Button>
            </div>
          )}
        </div>

        <fieldset className="field" disabled={managed}>
          <legend className="field__label">{t('profiles.picturePassword')}</legend>
          <span className="muted">{t('profiles.picturePasswordHint')}</span>
          <p>
            {hasPassword
              ? `🔒 ${t('profiles.picturePasswordSet')}`
              : t('profiles.picturePasswordOff')}
            {newPictures && ` ${newPictures.map((p) => PICTURES[p]).join(' ')}`}
          </p>
          {choosing ? (
            <>
              <p>{t('profiles.picturePasswordChoose')}</p>
              <PictureGrid
                onComplete={(pictures) => {
                  setNewPictures(pictures);
                  setChoosing(false);
                }}
              />
            </>
          ) : (
            <div className="row">
              <Button icon="🖼️" onClick={() => setChoosing(true)}>
                {t('profiles.picturePasswordChoose')}
              </Button>
              {hasPassword && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setNewPictures(null);
                    setPassword(undefined);
                  }}
                >
                  {t('profiles.picturePasswordRemove')}
                </Button>
              )}
            </div>
          )}
        </fieldset>

        <div className="row row--end">
          {existing && (
            <Button variant="danger" icon="🗑" onClick={() => void remove()}>
              {t('common:delete')}
            </Button>
          )}
          <Button type="submit" variant="primary" size="lg" icon="✓">
            {t('common:save')}
          </Button>
        </div>
      </form>
    </Screen>
  );
}
