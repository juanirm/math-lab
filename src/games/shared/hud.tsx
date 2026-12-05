import { useContext } from 'react';
import { Companion } from '../../features/companion/Companion';
import { ComboMeter, GemCounter } from '../../juice/Hud';
import { HudContext } from './hudContext';

export function HudBar() {
  const hud = useContext(HudContext);
  if (!hud) return null;
  return (
    <div className="hud">
      <ComboMeter meter={hud.comboMeter} pulse={hud.comboPulse} />
      <GemCounter gems={hud.gems} />
    </div>
  );
}

export function HudCompanion() {
  const hud = useContext(HudContext);
  if (!hud?.companion) return null;
  return (
    <div className="game__companion">
      <Companion
        name={hud.companion.name}
        mood={hud.companion.mood}
        say={hud.companion.say}
        size={96}
      />
    </div>
  );
}
