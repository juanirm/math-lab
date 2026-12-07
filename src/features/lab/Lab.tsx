import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import { explain, explainColumns } from '../../core/strategies';
import type { StrategyTrace, SubtractionMethod } from '../../core/types';
import { getKidSettings } from '../../storage';
import { Button } from '../../ui/Button';
import { Replay } from '../../games/shared/Replay';
import { useFormat } from '../../games/shared/useFormat';
import { play } from '../../juice/sound';
import { Screen } from '../../ui/Screen';
import { Segmented } from '../../ui/Segmented';
import { BaseTenBlocks, BeadString, Hands, TenFrame, type CounterKind } from '../../visuals';
import { RestScreen, useTimeGate } from '../play/time';
import { traceReplay } from '../practice/ProblemCard';

type Tab = 'play' | 'how';
type Model = 'frames' | 'beads' | 'hands' | 'blocks';

/** Laboratorio (GAMIFICATION §4): free manipulatives and "¿Cómo se hace?". No questions, no score. */
export function Lab() {
  const { t } = useTranslation('world');
  const profile = useActiveProfile();
  const { gate } = useTimeGate();
  const [tab, setTab] = useState<Tab>('how');
  if (!profile) return null;
  if (!gate.canPlay) return <RestScreen />;
  return (
    <Screen title={`🧪 ${t('lab.title')}`} onBack={() => navigate(`/play/${profile.id}`)}>
      <div className="lab__tabs">
        <Segmented
          label=""
          value={tab}
          options={[
            { value: 'how', label: `❓ ${t('lab.how')}` },
            { value: 'play', label: `🧮 ${t('lab.play')}` },
          ]}
          onChange={setTab}
        />
      </div>
      {tab === 'how' ? <HowIsItDone /> : <Manipulatives />}
    </Screen>
  );
}

function Manipulatives() {
  const { t } = useTranslation('world');
  const [model, setModel] = useState<Model>('frames');
  const [f1, setF1] = useState(0);
  const [f2, setF2] = useState(0);
  const [beads, setBeads] = useState(0);
  const [hands, setHands] = useState(0);
  const fmt = useFormat();
  const cells = (n: number, k: CounterKind) =>
    Array.from({ length: 10 }, (_, i) => (i < n ? k : null));
  const toggle = (n: number, i: number) => (i < n ? i : i + 1);
  return (
    <div className="lab">
      <Segmented
        label=""
        value={model}
        options={[
          { value: 'frames', label: t('lab.frames') },
          { value: 'beads', label: t('lab.beads') },
          { value: 'hands', label: t('lab.hands') },
          { value: 'blocks', label: t('lab.blocks') },
        ]}
        onChange={setModel}
      />
      {model === 'frames' && (
        <>
          <div className="puente__frames">
            <TenFrame
              cells={cells(f1, 'a')}
              mode="objects"
              onCellTap={(i) => (play('pop'), setF1(toggle(f1, i)))}
              label={fmt(f1)}
            />
            <TenFrame
              cells={cells(f2, 'b')}
              mode="objects"
              onCellTap={(i) => (play('pop'), setF2(toggle(f2, i)))}
              label={fmt(f2)}
            />
          </div>
          <p className="equation">
            {fmt(f1)} + {fmt(f2)} = {fmt(f1 + f2)}
          </p>
        </>
      )}
      {model === 'beads' && (
        <>
          <BeadString
            value={beads}
            total={20}
            mode="objects"
            onChange={(v) => (play('pop'), setBeads(v))}
            label={fmt(beads)}
          />
          <p className="equation">{fmt(beads)}</p>
        </>
      )}
      {model === 'blocks' && <BlocksBench />}
      {model === 'hands' && (
        <>
          <Hands
            value={hands}
            mode="objects"
            onChange={(v) => (play('pop'), setHands(v))}
            label={fmt(hands)}
          />
          <p className="equation">{fmt(hands)}</p>
        </>
      )}
    </div>
  );
}

/** Free base-ten blocks: add and remove, swap 10 for the next place, and back. */
function BlocksBench() {
  const { t } = useTranslation('world');
  const tg = useTranslation('games').t;
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const [c, setC] = useState([0, 0, 0, 0]);
  const value = c.reduce((s, n, p) => s + n * 10 ** p, 0);
  const set = (p: number, d: number) => {
    play('pop');
    setC((x) => x.map((n, i) => (i === p ? Math.max(0, Math.min(19, n + d)) : n)));
  };
  const trade = c.findIndex((n, p) => n >= 10 && p < 3);
  return (
    <>
      <BaseTenBlocks counts={c} label={fmt(value)} />
      <p className="equation">{t('lab.blocksTotal', { n: fmt(value) })}</p>
      <div className="tienda__shelf">
        {[3, 2, 1, 0].map((p) => (
          <div key={p} className="tienda__stock">
            <button
              type="button"
              className="tienda__btn"
              disabled={c[p] === 0}
              aria-label={tg('tienda.remove', { name: ts(`placeOne.${p as 0}`) })}
              onClick={() => set(p, -1)}
            >
              −
            </button>
            <span className="tienda__stock-name">{ts(`placeName.${p as 0}`)}</span>
            <button
              type="button"
              className="tienda__btn tienda__btn--add"
              aria-label={tg('tienda.add', { name: ts(`placeOne.${p as 0}`) })}
              onClick={() => set(p, 1)}
            >
              +
            </button>
          </div>
        ))}
      </div>
      {trade !== -1 && (
        <Button
          variant="primary"
          icon="🔁"
          onClick={() => {
            play('combo');
            setC((x) => x.map((n, i) => (i === trade ? n - 10 : i === trade + 1 ? n + 1 : n)));
          }}
        >
          {tg('tienda.trade', {
            from: ts(`placeName.${trade as 0}`),
            to: ts(`placeOne.${(trade + 1) as 1}`),
          })}
        </Button>
      )}
    </>
  );
}

const KEYS = ['7', '8', '9', '+', '4', '5', '6', '−', '1', '2', '3', '⌫', '0', '='] as const;

/** "¿Cómo se hace?": type a sum or a subtraction and watch the strategy, spoken. */
function HowIsItDone() {
  const { t, i18n } = useTranslation('world');
  const ts = useTranslation('strategies').t;
  const tp = useTranslation('parent').t;
  const fmt = useFormat();
  const [text, setText] = useState('');
  const [shown, setShown] = useState<{
    a: number;
    op: '+' | '-';
    b: number;
    trace: StrategyTrace;
  } | null>(null);
  const [error, setError] = useState(false);
  const [view, setView] = useState<'mental' | 'columns'>('mental');
  const [method, setMethod] = useState<SubtractionMethod>('borrow');
  const profile = useActiveProfile();
  useEffect(() => {
    if (!profile) return;
    void getKidSettings(profile.id).then((k) => setMethod(k.subtractionMethod));
  }, [profile]);
  const ref = useRef({ text, go: () => {} });

  const parse = (s: string) => {
    const m = s.match(/^(\d{1,4})([+−])(\d{1,4})$/);
    if (!m) return null;
    return { a: Number(m[1]), op: (m[2] === '+' ? '+' : '-') as '+' | '-', b: Number(m[3]) };
  };
  const go = () => {
    const q = parse(text);
    const mental = q && explain(q.a, q.op, q.b);
    const cols = q && explainColumns(q.a, q.op, q.b, method);
    if (!q || (!mental && !cols)) return setError(true);
    setError(false);
    // Two 2-digit numbers can be done either way; bigger ones only in columns.
    setView(mental ? 'mental' : 'columns');
    setShown({ ...q, trace: (mental ?? cols)! });
  };
  const press = (k: string) => {
    setError(false);
    if (k === '⌫') return setText((s) => s.slice(0, -1));
    if (k === '=') return go();
    setText((s) => (s.length < 9 ? s + k : s));
  };
  useEffect(() => {
    ref.current = { text, go };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === '+') press('+');
      else if (e.key === '-') press('−');
      else if (e.key === 'Backspace') press('⌫');
      else if (e.key === 'Enter' || e.key === '=') ref.current.go();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (shown) {
    const sign = shown.op === '+' ? '+' : '−';
    const mental = explain(shown.a, shown.op, shown.b);
    const canColumns = Math.max(shown.a, shown.b) >= 10;
    const trace =
      view === 'columns'
        ? explainColumns(shown.a, shown.op, shown.b, method)!
        : (mental ?? shown.trace);
    return (
      <div className="lab">
        <p className="equation">
          {fmt(shown.a)} {sign} {fmt(shown.b)} = {fmt(shown.trace.result)}
        </p>
        {mental && canColumns && (
          <Segmented
            label=""
            value={view}
            options={[
              { value: 'mental' as const, label: `💭 ${t('lab.mental')}` },
              { value: 'columns' as const, label: `▥ ${t('lab.columns')}` },
            ]}
            onChange={setView}
          />
        )}
        {view === 'columns' && shown.op === '-' && (
          <Segmented
            label={t('lab.method')}
            value={method}
            options={[
              { value: 'borrow' as const, label: tp('profiles.subBorrow') },
              { value: 'equal' as const, label: tp('profiles.subEqual') },
            ]}
            onChange={setMethod}
          />
        )}
        <Replay
          key={`${shown.a}${shown.op}${shown.b}${view}${method}`}
          steps={traceReplay(
            {
              strategy: trace,
              prompt:
                view === 'columns'
                  ? { kind: 'column', op: shown.op, a: shown.a, b: shown.b }
                  : { kind: 'binary', op: shown.op, a: shown.a, b: shown.b },
            },
            ts,
            fmt,
          )}
          locale={i18n.language}
          onWatched={() => undefined}
          continueLabel={t('lab.another')}
          onContinue={() => {
            setShown(null);
            setText('');
          }}
        />
      </div>
    );
  }

  return (
    <div className="lab">
      <h2 className="game__prompt">{t('lab.howPrompt')}</h2>
      <p className="equation lab__display" aria-live="polite">
        {text || '…'}
      </p>
      {error && <p className="field__error">{t('lab.unsupported')}</p>}
      <div className="lab__keys">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            className={`numpad__key ${k === '=' ? 'numpad__key--ok' : ''}`}
            onClick={() => press(k)}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
