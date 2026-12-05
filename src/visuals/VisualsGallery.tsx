import { useState } from 'react';
import {
  BeadString,
  BondDiagram,
  fivesFill,
  addendsFill,
  Hands,
  NumberLine,
  Peekable,
  TenFrame,
} from '.';
import { navigate } from '../app/router';
import { Screen } from '../ui/Screen';
import { Segmented } from '../ui/Segmented';
import type { ModelMode } from './types';

/** Unlinked page (#/dev/visuals) to check every model at every level on the tablet. */
export function VisualsGallery() {
  const [mode, setMode] = useState<ModelMode>('objects');
  const [n, setN] = useState(7);
  const toggleCell = (i: number) => setN(i < n ? i : i + 1);
  return (
    <Screen title="Visual models" onBack={() => navigate('/')}>
      <Segmented
        label="Mode"
        value={mode}
        options={[
          { value: 'objects', label: 'objects' },
          { value: 'picture', label: 'picture' },
          { value: 'hidden', label: 'hidden' },
        ]}
        onChange={setMode}
      />
      <p>value: {n}</p>
      <div className="gallery">
        <Peekable mode={mode}>
          <TenFrame
            cells={fivesFill(n)}
            mode={mode}
            onCellTap={toggleCell}
            label={`ten-frame ${n}`}
          />
        </Peekable>
        <Peekable mode={mode}>
          <TenFrame cells={addendsFill(8, 2)} ghost={[8, 9]} highlight={[8, 9]} label="8 and 2" />
        </Peekable>
        <Peekable mode={mode}>
          <BeadString value={n} mode={mode} onChange={setN} label={`beads ${n}`} />
        </Peekable>
        <Peekable mode={mode}>
          <Hands value={n} mode={mode} onChange={setN} label={`hands ${n}`} />
        </Peekable>
        <BondDiagram whole={10} parts={[n > 10 ? 10 : n, null]} highlight={1} label="bond" />
        <NumberLine
          min={7}
          max={14}
          marks={[8, 10, 13]}
          emphasize={10}
          jumps={[
            { from: 8, to: 10, label: '+2' },
            { from: 10, to: 13, label: '+3' },
          ]}
          label="8 + 5 on a number line"
        />
      </div>
    </Screen>
  );
}
