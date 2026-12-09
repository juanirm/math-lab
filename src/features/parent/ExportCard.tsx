import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import { answersCsv, csvStyle, skillsCsv } from '../../core/exportCsv';
import { dayKey } from '../../core/time';
import { zipFiles } from '../../core/zip';
import { importProgress, otherFileKind, progressFile, progressSource } from '../../family/progress';
import { getAuthor, getReader } from '../../storage';
import { Button } from '../../ui/Button';
import { saveFile } from '../../ui/saveFile';
import { kidSkillRows } from '../homework/skillRows';

type Role = 'author' | 'reader' | 'none';
const ALL = 'all';

/**
 * «Exportar progreso» (FAMILY-SYNC §11): the report as a PDF, the data as CSV
 * for a spreadsheet, and on a linked tablet the encrypted file for the
 * parents' computer. On the computer, the same card opens that file.
 */
export function ExportCard() {
  const { t, i18n } = useTranslation('parent');
  const th = useTranslation('homework').t;
  const profiles = useApp((s) => s.profiles);
  const [kid, setKid] = useState<string>(ALL);
  const [role, setRole] = useState<Role>('none');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; lines: string[] }>();
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void Promise.all([getAuthor(), getReader()]).then(([a, r]) =>
      setRole(a ? 'author' : r && r.rev > 0 ? 'reader' : 'none'),
    );
  }, []);

  if (!profiles.length) return null;
  const chosen = kid === ALL ? profiles : profiles.filter((p) => p.id === kid);
  const today = dayKey(new Date());
  const done = (r: Awaited<ReturnType<typeof saveFile>>, name: string) =>
    r !== 'cancelled' && setMessage({ ok: true, lines: [t('export.saved', { name })] });

  const csv = async () => {
    setBusy(true);
    setMessage(undefined);
    const style = csvStyle(i18n.language);
    const skillName = (s: string) => th(`skills.${s as 'A1'}`);
    const kids = await Promise.all(
      chosen.map(async (p) => ({
        nickname: p.nickname,
        attempts: (await progressSource(p.id)).attempts,
        rows: await kidSkillRows(p.id),
      })),
    );
    const answers = answersCsv(
      kids,
      {
        headers: t('export.answerCols', { returnObjects: true }) as never,
        yes: t('export.yes'),
        no: t('export.no'),
        skillName,
        support: (s) => th(`support.${s}`),
      },
      style,
    );
    const skills = skillsCsv(
      kids,
      {
        headers: t('export.skillCols', { returnObjects: true }) as never,
        skillName,
        status: (s) => th(`picker.statuses.${s}`),
        concern: (c) => th(`picker.concerns.${c}`),
      },
      style,
    );
    const name = `math-lab-datos-${today}.zip`;
    const zip = zipFiles([
      { name: t('export.answersFile'), text: answers },
      { name: t('export.skillsFile'), text: skills },
    ]);
    setBusy(false);
    done(await saveFile(name, zip as Uint8Array<ArrayBuffer>, 'application/zip'), name);
  };

  const mlab = async () => {
    setBusy(true);
    setMessage(undefined);
    const file = await progressFile();
    setBusy(false);
    if (!file) return;
    done(await saveFile(file.name, file.text, 'application/octet-stream'), file.name);
  };

  const open = async (f: File) => {
    setBusy(true);
    setMessage(undefined);
    const text = await f.text();
    const res = await importProgress(text);
    setBusy(false);
    if (!res.ok) {
      const other = res.reason === 'notMathLab' ? otherFileKind(f.name, text) : null;
      setMessage({
        ok: false,
        lines: [other ? t(`export.errors.other.${other}`) : t(`export.errors.${res.reason}`)],
      });
      return;
    }
    const date = new Date(res.exportedAt).toLocaleString(i18n.language, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    setMessage({
      ok: res.kids.some((k) => k.state === 'saved'),
      lines: [
        t('export.opened', { date }),
        ...res.kids.map((k) => t(`export.kid.${k.state}`, { name: k.nickname, count: k.answers })),
      ],
    });
  };

  return (
    <section className="card">
      <h2 className="card__title">📤 {t('export.title')}</h2>
      <p className="muted">{t('export.hint')}</p>
      <h3 className="card__sub">{t('export.viewTitle')}</h3>
      <label className="field">
        <span className="field__label">{t('export.kidLabel')}</span>
        <select className="field__input" value={kid} onChange={(e) => setKid(e.target.value)}>
          <option value={ALL}>{t('export.all')}</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nickname}
            </option>
          ))}
        </select>
      </label>
      <div className="row">
        <Button icon="🖨️" disabled={kid === ALL} onClick={() => navigate(`/parent/report/${kid}`)}>
          {t('export.pdf')}
        </Button>
        <Button icon="📊" disabled={busy} onClick={() => void csv()}>
          {t('export.csv')}
        </Button>
      </div>
      <p className="muted">
        {kid === ALL ? t('export.pdfPick') : t('export.pdfHint')} {t('export.csvWarn')}
      </p>
      <h3 className="card__sub">{t('export.moveTitle')}</h3>
      {role === 'reader' && (
        <div className="row">
          <Button variant="primary" icon="💻" disabled={busy} onClick={() => void mlab()}>
            {t('export.mlab')}
          </Button>
        </div>
      )}
      {role === 'author' && (
        <div className="row">
          <Button
            variant="primary"
            icon="📱"
            disabled={busy}
            onClick={() => fileInput.current?.click()}
          >
            {t('export.open')}
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".mlab,application/octet-stream,application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void open(f);
            }}
          />
        </div>
      )}
      <p className="muted">
        {role === 'reader'
          ? t('export.mlabHint')
          : role === 'author'
            ? t('export.openHint')
            : t('export.mlabNeedsLink')}
      </p>
      {message && (
        <div role="status" className={message.ok ? 'msg msg--ok' : 'msg msg--warn'}>
          {message.lines.map((l, i) => (
            <p key={i}>
              {i === 0 ? (message.ok ? '✓ ' : '⚠ ') : ''}
              {l}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
