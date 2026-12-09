import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import type { Pairing } from '../../codec/family';
import { fingerprint, PASSPHRASE_MIN } from '../../family/crypto';
import {
  becomeAuthor,
  changeLink,
  checkNow,
  mapKids,
  pair,
  pairingCode,
  publish,
  readPairingCode,
  restoreAuthor,
  testLink,
  type CheckResult,
  type LinkProblem,
} from '../../family/sync';
import {
  clearFamily,
  getAuthor,
  getReader,
  listProfiles,
  type AuthorRecord,
  type Profile,
  type ReaderRecord,
} from '../../storage';
import { Button } from '../../ui/Button';
import { Toggle } from '../../ui/Toggle';
import { onlySigned, setOnlySigned } from '../../family/links';
import { QrCode } from '../../ui/QrCode';
import { Screen } from '../../ui/Screen';

/**
 * "Configuración familiar" (FAMILY-SYNC): the parents' desktop publishes a
 * signed, encrypted config; the tablet pairs once and picks it up. All of it
 * behind the parent PIN.
 */
export function FamilyScreen() {
  const { t } = useTranslation('parent');
  const [state, setState] = useState<{ author?: AuthorRecord; reader?: ReaderRecord } | null>(null);
  const [tick, setTick] = useState(0);
  const reload = useCallback(async () => setTick((n) => n + 1), []);
  useEffect(() => {
    let cancelled = false;
    void Promise.all([getAuthor(), getReader()]).then(([author, reader]) => {
      if (!cancelled) setState({ ...(author ? { author } : {}), ...(reader ? { reader } : {}) });
    });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  return (
    <Screen title={`🔗 ${t('family.title')}`} onBack={() => navigate('/parent')}>
      <div className="pform family">
        {!state ? null : state.author ? (
          <AuthorView author={state.author} reload={reload} />
        ) : state.reader ? (
          <ReaderView reader={state.reader} reload={reload} />
        ) : (
          <Choose reload={reload} />
        )}
      </div>
    </Screen>
  );
}

// ---------- helpers ----------

function download(text: string, name: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function Msg({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p role="status" className={ok ? 'msg msg--ok' : 'msg msg--warn'}>
      {ok ? '✓ ' : '⚠ '}
      {children}
    </p>
  );
}

function Fingerprint({ emoji }: { emoji: string[] }) {
  const { t } = useTranslation('parent');
  return (
    <p className="family__print" aria-label={t('family.fingerprint')}>
      {emoji.map((e, i) => (
        <span key={i}>{e}</span>
      ))}
    </p>
  );
}

function useFingerprint(pub: AuthorRecord['pub'] | undefined) {
  const [emoji, setEmoji] = useState<string[]>([]);
  useEffect(() => {
    if (pub) void fingerprint(pub).then(setEmoji);
  }, [pub]);
  return emoji;
}

const when = (iso: string | undefined, locale: string) =>
  iso ? new Date(iso).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

function Forget({ reload, label }: { reload: () => Promise<void>; label: string }) {
  const { t } = useTranslation('parent');
  return (
    <section className="card">
      <Button
        variant="ghost"
        onClick={() => {
          if (!window.confirm(t('family.forgetConfirm'))) return;
          void clearFamily().then(reload);
        }}
      >
        {label}
      </Button>
    </section>
  );
}

// ---------- not set up yet ----------

function Choose({ reload }: { reload: () => Promise<void> }) {
  const { t } = useTranslation('parent');
  const [mode, setMode] = useState<'author' | 'reader' | 'restore' | null>(null);
  if (mode === 'author') return <AuthorSetup reload={reload} onCancel={() => setMode(null)} />;
  if (mode === 'restore') return <AuthorRestore reload={reload} onCancel={() => setMode(null)} />;
  if (mode === 'reader') return <ReaderPair reload={reload} onCancel={() => setMode(null)} />;
  return (
    <section className="card">
      <p>{t('family.intro')}</p>
      <div className="family__choices">
        <Button variant="primary" size="lg" icon="💻" onClick={() => setMode('author')}>
          {t('family.isAuthor')}
        </Button>
        <Button size="lg" icon="📱" onClick={() => setMode('reader')}>
          {t('family.isReader')}
        </Button>
      </div>
      <p className="muted">
        {t('family.restoreHint')}{' '}
        <button type="button" className="linklike" onClick={() => setMode('restore')}>
          {t('family.restore')}
        </button>
      </p>
    </section>
  );
}

function Passphrase({
  onSubmit,
  confirm,
  submit,
}: {
  onSubmit(pass: string): Promise<void>;
  confirm: boolean;
  submit: string;
}) {
  const { t } = useTranslation('parent');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [busy, setBusy] = useState(false);
  const short = a.length < PASSPHRASE_MIN;
  const differ = confirm && a !== b;
  return (
    <form
      className="family__form"
      onSubmit={(e) => {
        e.preventDefault();
        if (short || differ) return;
        setBusy(true);
        void onSubmit(a).finally(() => setBusy(false));
      }}
    >
      <label>
        {t('family.passphrase')}
        <input
          type="password"
          autoComplete="new-password"
          value={a}
          onChange={(e) => setA(e.target.value)}
        />
      </label>
      {confirm && (
        <label>
          {t('family.passphraseAgain')}
          <input
            type="password"
            autoComplete="new-password"
            value={b}
            onChange={(e) => setB(e.target.value)}
          />
        </label>
      )}
      <p className="muted">{t('family.passphraseHint', { count: PASSPHRASE_MIN })}</p>
      <Button type="submit" variant="primary" disabled={busy || short || differ}>
        {busy ? t('family.working') : submit}
      </Button>
    </form>
  );
}

function AuthorSetup({ reload, onCancel }: { reload: () => Promise<void>; onCancel(): void }) {
  const { t } = useTranslation('parent');
  return (
    <section className="card">
      <h2 className="card__title">💻 {t('family.isAuthor')}</h2>
      <p>{t('family.authorSetup')}</p>
      <Passphrase
        confirm
        submit={t('family.makeKeys')}
        onSubmit={async (pass) => {
          download(await becomeAuthor(pass), 'math-lab-llaves.json');
          await reload();
        }}
      />
      <Button variant="ghost" onClick={onCancel}>
        {t('family.cancel')}
      </Button>
    </section>
  );
}

function AuthorRestore({ reload, onCancel }: { reload: () => Promise<void>; onCancel(): void }) {
  const { t } = useTranslation('parent');
  const [file, setFile] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  return (
    <section className="card">
      <h2 className="card__title">🔑 {t('family.restore')}</h2>
      <input
        type="file"
        accept="application/json,.json"
        aria-label={t('family.keysFile')}
        onChange={(e) => void e.target.files?.[0]?.text().then(setFile)}
      />
      {file && (
        <Passphrase
          confirm={false}
          submit={t('family.restore')}
          onSubmit={async (pass) => {
            setBad(false);
            if (await restoreAuthor(file, pass)) await reload();
            else setBad(true);
          }}
        />
      )}
      {bad && <Msg ok={false}>{t('family.restoreBad')}</Msg>}
      <Button variant="ghost" onClick={onCancel}>
        {t('family.cancel')}
      </Button>
    </section>
  );
}

// ---------- the parents' desktop ----------

function problemText(
  t: ReturnType<typeof useTranslation<'parent'>>['t'],
  p: LinkProblem | 'older',
) {
  return t(`family.problems.${p}`);
}

function AuthorView({ author, reload }: { author: AuthorRecord; reload: () => Promise<void> }) {
  const { t, i18n } = useTranslation('parent');
  const emoji = useFingerprint(author.pub);
  const [published, setPublished] = useState<{ ok: boolean; text: string }>();
  const [link, setLink] = useState(author.url ?? '');
  const [test, setTest] = useState<{ ok: boolean; text: string }>();
  const [busy, setBusy] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const code = pairingCode(author);

  const doPublish = async () => {
    const r = await publish();
    if (!r.ok) {
      setPublished({ ok: false, text: t('family.publishBad', { field: r.field }) });
      return;
    }
    download(r.text, 'familia.mlab');
    setPublished({ ok: true, text: t('family.published') });
    await reload();
  };

  const doTest = async () => {
    setBusy(true);
    const r = await testLink(link);
    setBusy(false);
    setTest(
      r.ok ? { ok: true, text: t('family.testOk') } : { ok: false, text: problemText(t, r.reason) },
    );
    await reload();
  };

  return (
    <>
      <section className="card">
        <h2 className="card__title">💻 {t('family.authorTitle')}</h2>
        <Fingerprint emoji={emoji} />
        <p className="muted">
          {author.rev
            ? t('family.lastPublished', {
                date: when(author.publishedAt, i18n.language),
              })
            : t('family.notPublished')}
        </p>
        <p>{t('family.publishHint')}</p>
        <Button variant="primary" icon="📤" onClick={() => void doPublish()}>
          {t('family.publish')}
        </Button>
        {published && <Msg ok={published.ok}>{published.text}</Msg>}
      </section>

      <section className="card">
        <h2 className="card__title">🔗 {t('family.linkTitle')}</h2>
        <p className="muted">{t('family.linkHint')}</p>
        <div className="family__link">
          <input
            type="url"
            inputMode="url"
            value={link}
            placeholder="https://…"
            aria-label={t('family.link')}
            onChange={(e) => setLink(e.target.value)}
          />
          <Button disabled={busy || !link.trim() || !author.rev} onClick={() => void doTest()}>
            {busy ? t('family.working') : t('family.test')}
          </Button>
        </div>
        {test && <Msg ok={test.ok}>{test.text}</Msg>}
      </section>

      <section className="card">
        <h2 className="card__title">📱 {t('family.pairTitle')}</h2>
        {!code ? (
          <p className="muted">{t('family.pairNeedsLink')}</p>
        ) : showCode ? (
          <div className="family__qr">
            <p>{t('family.pairSteps')}</p>
            <QrCode text={code} label={t('family.qrLabel')} size={260} />
            <Fingerprint emoji={emoji} />
            <details>
              <summary>{t('family.pairText')}</summary>
              <textarea readOnly rows={4} value={code} aria-label={t('family.pairText')} />
            </details>
            <Button onClick={() => setShowCode(false)}>{t('family.hideCode')}</Button>
          </div>
        ) : (
          <>
            <p className="muted">{t('family.codeSecret')}</p>
            <Button variant="primary" icon="🔳" onClick={() => setShowCode(true)}>
              {t('family.showCode')}
            </Button>
          </>
        )}
      </section>

      <section className="card">
        <h2 className="card__title">🔑 {t('family.keysTitle')}</h2>
        <p className="muted">{t('family.keysHint')}</p>
        <Button icon="⬇" onClick={() => download(author.backup, 'math-lab-llaves.json')}>
          {t('family.saveKeys')}
        </Button>
      </section>
      <Forget reload={reload} label={t('family.forgetAuthor')} />
    </>
  );
}

// ---------- the tablet ----------

interface Detector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
type DetectorCtor = new (opts: { formats: string[] }) => Detector;
const BarcodeDetectorCtor = (): DetectorCtor | undefined =>
  (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;

/** Scans a QR code with the camera (Chrome on Android); stops when it finds one. */
function Scanner({ onCode }: { onCode(code: string): void }) {
  const { t } = useTranslation('parent');
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const Ctor = BarcodeDetectorCtor();
    if (!Ctor) return;
    let stream: MediaStream | null = null;
    let stop = false;
    const detector = new Ctor({ formats: ['qr_code'] });
    void navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then(async (s) => {
        stream = s;
        if (!video.current) return;
        video.current.srcObject = s;
        await video.current.play();
        while (!stop) {
          const found = await detector.detect(video.current).catch(() => []);
          const hit = found.find((f) => f.rawValue.startsWith('mathlab-pair:'));
          if (hit) return onCode(hit.rawValue);
          await new Promise((r) => setTimeout(r, 300));
        }
      })
      .catch(() => setError(true));
    return () => {
      stop = true;
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, [onCode]);
  if (error) return <Msg ok={false}>{t('family.cameraBad')}</Msg>;
  return (
    <video ref={video} className="family__video" muted playsInline aria-label={t('family.scan')} />
  );
}

function ReaderPair({ reload, onCancel }: { reload: () => Promise<void>; onCancel(): void }) {
  const { t } = useTranslation('parent');
  const [scanning, setScanning] = useState(false);
  const [pasted, setPasted] = useState('');
  const [found, setFound] = useState<{ pairing: Pairing; emoji: string[] } | null>(null);
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const canScan = typeof window !== 'undefined' && !!BarcodeDetectorCtor();

  const read = useCallback(async (code: string) => {
    setScanning(false);
    const r = await readPairingCode(code);
    setBad(!r);
    setFound(r);
  }, []);

  if (found) {
    return (
      <section className="card">
        <h2 className="card__title">📱 {t('family.isReader')}</h2>
        <p>{t('family.checkPrint')}</p>
        <Fingerprint emoji={found.emoji} />
        <div className="row">
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void pair(found.pairing).then(reload);
            }}
          >
            {busy ? t('family.working') : t('family.printSame')}
          </Button>
          <Button onClick={() => setFound(null)}>{t('family.printDiffer')}</Button>
        </div>
      </section>
    );
  }

  return (
    <section className="card">
      <h2 className="card__title">📱 {t('family.isReader')}</h2>
      <p>{t('family.readerSetup')}</p>
      {canScan &&
        (scanning ? (
          <Scanner onCode={(c) => void read(c)} />
        ) : (
          <Button variant="primary" icon="📷" onClick={() => setScanning(true)}>
            {t('family.scan')}
          </Button>
        ))}
      <label className="family__paste">
        {t('family.paste')}
        <textarea rows={3} value={pasted} onChange={(e) => setPasted(e.target.value)} />
      </label>
      <Button disabled={!pasted.trim()} onClick={() => void read(pasted)}>
        {t('family.usePasted')}
      </Button>
      {bad && <Msg ok={false}>{t('family.pairBad')}</Msg>}
      <Button variant="ghost" onClick={onCancel}>
        {t('family.cancel')}
      </Button>
    </section>
  );
}

function checkText(t: ReturnType<typeof useTranslation<'parent'>>['t'], r: CheckResult) {
  if (r.state === 'refused') return { ok: false, text: problemText(t, r.reason) };
  return { ok: true, text: t(`family.check.${r.state}`) };
}

function ReaderView({ reader, reload }: { reader: ReaderRecord; reload: () => Promise<void> }) {
  const { t, i18n } = useTranslation('parent');
  const load = useApp((s) => s.load);
  const emoji = useFingerprint(reader.pairing.pub);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string }>();
  const [link, setLink] = useState(reader.pairing.url);

  const check = async () => {
    setBusy(true);
    const r = await checkNow({ force: true });
    setBusy(false);
    setResult(checkText(t, r));
    await load();
    await reload();
  };

  return (
    <>
      {reader.pending && (
        <Mapping
          reader={reader}
          onDone={async () => {
            await load();
            await reload();
          }}
        />
      )}
      <section className="card">
        <h2 className="card__title">📱 {t('family.readerTitle')}</h2>
        <Fingerprint emoji={emoji} />
        <p>
          {reader.rev
            ? t('family.applied', {
                date: when(reader.issuedAt, i18n.language),
                checked: when(reader.checkedAt, i18n.language),
              })
            : t('family.nothingYet')}
        </p>
        {reader.lastError && !result && (
          <Msg ok={false}>
            {t('family.lastError', { date: when(reader.lastError.at, i18n.language) })}{' '}
            {problemText(t, reader.lastError.reason as LinkProblem)}
          </Msg>
        )}
        <Button variant="primary" icon="🔄" disabled={busy} onClick={() => void check()}>
          {busy ? t('family.working') : t('family.checkNow')}
        </Button>
        {result && <Msg ok={result.ok}>{result.text}</Msg>}
      </section>
      <section className="card">
        <h2 className="card__title">🔗 {t('family.linkTitle')}</h2>
        <p className="muted">{t('family.readerLinkHint')}</p>
        <div className="family__link">
          <input
            type="url"
            value={link}
            aria-label={t('family.link')}
            onChange={(e) => setLink(e.target.value)}
          />
          <Button
            disabled={link.trim() === reader.pairing.url}
            onClick={() =>
              void changeLink(link).then((ok) => {
                setResult(ok ? undefined : { ok: false, text: problemText(t, 'badLink') });
                if (ok) void check();
              })
            }
          >
            {t('family.saveLink')}
          </Button>
        </div>
      </section>
      <section className="card">
        <h2 className="card__title">📚 {t('family.signedTitle')}</h2>
        <Toggle
          label={t('family.onlySigned')}
          checked={onlySigned(reader)}
          onChange={(on) => void setOnlySigned(on).then(reload)}
        />
        <p className="muted">{t('family.onlySignedHint')}</p>
      </section>
      <Forget reload={reload} label={t('family.forgetReader')} />
    </>
  );
}

/** Which local profile is each kid of the config? Asked once. */
function Mapping({ reader, onDone }: { reader: ReaderRecord; onDone(): Promise<void> }) {
  const { t } = useTranslation('parent');
  const kids = reader.pending!.payload.kids;
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [choice, setChoice] = useState<Record<string, string>>({});
  useEffect(() => {
    void listProfiles().then((ps) => {
      setProfiles(ps);
      const guess: Record<string, string> = {};
      for (const k of kids) {
        const same = ps.find((p) => p.nickname.toLowerCase() === k.nickname.toLowerCase());
        guess[k.id] = reader.mapping[k.id] ?? same?.id ?? 'new';
      }
      setChoice(guess);
    });
  }, [kids, reader.mapping]);
  const picked = Object.values(choice).filter((c) => c !== 'new');
  const dup = new Set(picked).size !== picked.length;
  return (
    <section className="card family__mapping">
      <h2 className="card__title">🧒 {t('family.mapTitle')}</h2>
      <p>{t('family.mapHint')}</p>
      {kids.map((k) => (
        <label key={k.id} className="family__map">
          <strong>{k.nickname}</strong>
          <select
            value={choice[k.id] ?? 'new'}
            onChange={(e) => setChoice((c) => ({ ...c, [k.id]: e.target.value }))}
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {t('family.mapIs', { name: p.nickname })}
              </option>
            ))}
            <option value="new">{t('family.mapNew')}</option>
          </select>
        </label>
      ))}
      {dup && <Msg ok={false}>{t('family.mapDup')}</Msg>}
      <Button
        variant="primary"
        disabled={dup || kids.some((k) => !choice[k.id])}
        onClick={() => void mapKids(choice).then(onDone)}
      >
        {t('family.mapSave')}
      </Button>
    </section>
  );
}
