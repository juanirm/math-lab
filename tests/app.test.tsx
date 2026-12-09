import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/i18n';
import { App } from '../src/app/App';
import { useApp } from '../src/app/store';
import { resetDbForTests } from '../src/storage/db';
import {
  createProfile,
  getKidSettings,
  getProgress,
  hashSecret,
  listAttempts,
  listProfiles,
  listRewards,
  picturePasswordSecret,
  getIntrosSeen,
} from '../src/storage';
import { balance } from '../src/core/rewards';
import { encode, type Assignment } from '../src/core/homework';
import { assignToKid, listKidAssignments } from '../src/storage';

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false], updateServiceWorker: vi.fn() }),
}));

beforeEach(async () => {
  // A Monday at 10:00, so the default play days (weekdays) allow play.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 7, 10, 0));
  await resetDbForTests();
  useApp.setState({ ready: false, profiles: [], activeProfileId: null, parentUnlocked: false });
  window.location.hash = '/';
});

afterEach(() => {
  vi.useRealTimers();
});

async function typePin(user: ReturnType<typeof userEvent.setup>, pin: string) {
  for (const d of pin) await user.click(screen.getByRole('button', { name: `Cifra ${d}` }));
}

describe('app (es-ES)', () => {
  it('first run: create PIN, add a profile with limits, see it in the picker', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText('Pide a un adulto que cree tu perfil.')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Padres/ }));
    expect(await screen.findByText('Crea un PIN de 4 cifras')).toBeTruthy();
    await typePin(user, '2468');
    expect(await screen.findByText('Repite el PIN')).toBeTruthy();
    await typePin(user, '2468');

    await user.click(await screen.findByRole('button', { name: /Añadir perfil/ }));
    await user.type(screen.getByRole('textbox'), 'Explorer');
    await user.click(screen.getByRole('radio', { name: 'Búho' }));
    await user.click(screen.getByRole('radio', { name: '45 min' }));
    await user.click(screen.getByRole('radio', { name: 'Todos los días' }));
    await user.click(screen.getByRole('button', { name: /Guardar/ }));

    await screen.findByText('Explorer', { selector: 'strong' });
    const [p] = await listProfiles();
    expect(p).toMatchObject({ nickname: 'Explorer', avatar: 'owl', locale: 'es-ES' });
    expect(await getKidSettings(p!.id)).toMatchObject({ dailyMinutes: 45, playDays: 'everyday' });

    // leaving the parent area locks it again
    await user.click(screen.getByRole('button', { name: /Volver/ }));
    expect(await screen.findByText('¿Quién juega?')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Padres/ }));
    expect(await screen.findByText('Escribe el PIN de padres')).toBeTruthy();
    await typePin(user, '1111');
    expect(await screen.findByText('PIN incorrecto')).toBeTruthy();
  });

  it('picture password lets the right kid in and keeps others out', async () => {
    await createProfile({
      nickname: 'Kid A',
      avatar: 'fox',
      locale: 'es-ES',
      picturePassword: await hashSecret(picturePasswordSecret(['star', 'fish', 'moon'])),
    });
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /Kid A/ }));
    expect(await screen.findByText('Toca tus 3 dibujos')).toBeTruthy();

    for (const name of ['Manzana', 'Cohete', 'Pez'])
      await user.click(screen.getByRole('button', { name }));
    expect(await screen.findByText('¡Casi! Prueba otra vez')).toBeTruthy();

    for (const name of ['Luna', 'Estrella', 'Pez'])
      await user.click(screen.getByRole('button', { name }));
    expect(await screen.findByText('Elige un huevo')).toBeTruthy();
  });

  it('a kid route without unlocking goes back to the picker', async () => {
    const p = await createProfile({ nickname: 'Kid B', avatar: 'cat', locale: 'en' });
    window.location.hash = `/play/${p.id}`;
    render(<App />);
    await waitFor(() => expect(window.location.hash).toBe('#/'));
    await act(async () => {});
    expect(screen.getByText('¿Quién juega?')).toBeTruthy();
  });
});

describe('PIN pad', () => {
  it('accepts a PIN typed quickly on a keyboard', async () => {
    const user = userEvent.setup();
    render(<App />);
    window.location.hash = '/parent';
    expect(await screen.findByText('Crea un PIN de 4 cifras')).toBeTruthy();
    await user.keyboard('9753');
    expect(await screen.findByText('Repite el PIN')).toBeTruthy();
    await user.keyboard('9753');
    expect(await screen.findByRole('button', { name: /Añadir perfil/ })).toBeTruthy();
  });
});

describe('play session', () => {
  it('an answer before the help appears is logged as independent and pays the no-help bonus', async () => {
    const p = await createProfile({
      nickname: 'Kid C',
      avatar: 'frog',
      locale: 'es-ES',
      companion: { name: 'Lumi', hatchedAt: '2026-12-05T00:00:00Z' },
    });
    useApp.setState({ activeProfileId: p.id });
    window.location.hash = `/play/${p.id}/game/amigos/ten`;
    const user = userEvent.setup();
    render(<App />);
    useApp.setState({ activeProfileId: p.id });
    // A new topic starts with its explanation, step by step, then the game.
    expect(
      await screen.findByRole('dialog', { name: '¿Cómo va esto?' }, { timeout: 3000 }),
    ).toBeTruthy();
    while (!screen.queryByRole('button', { name: /¡A jugar!/ }))
      await user.click(screen.getByRole('button', { name: /Siguiente paso/ }));
    await user.click(screen.getByRole('button', { name: /¡A jugar!/ }));
    await waitFor(async () => expect(await getIntrosSeen(p.id)).toEqual(['A4']));
    const eq = await screen.findByText(
      (_, el) => el?.classList.contains('equation') ?? false,
      {},
      { timeout: 3000 },
    );
    const [, known, total] = eq.textContent!.match(/(\d+)\s*\+\s*\?\s*=\s*(\d+)/)!;
    await user.click(screen.getByRole('button', { name: String(Number(total) - Number(known)) }));
    await waitFor(async () => expect(await listAttempts(p.id, 'A4')).toHaveLength(1));
    const [a] = await listAttempts(p.id, 'A4');
    expect(a).toMatchObject({
      correct: true,
      support: 'numbers',
      offered: 'objects',
      peeked: false,
      game: 'amigos',
      source: 'adventure',
    });
    await waitFor(async () => expect(balance(await listRewards(p.id), 'gems')).toBe(4));
    expect((await getProgress(p.id)).support.A4).toBe('objects');

    // Next problem: answer with a physical keyboard.
    await waitFor(() => expect(document.querySelectorAll('.game__dots .is-ok')).toHaveLength(1), {
      timeout: 3000,
    });
    const eq2 = document.querySelector('.equation')!.textContent!;
    const [, k2, t2] = eq2.match(/(\d+)\s*\+\s*\?\s*=\s*(\d+)/)!;
    await user.keyboard(String(Number(t2) - Number(k2)));
    await waitFor(async () => expect(await listAttempts(p.id, 'A4')).toHaveLength(2));
    expect((await listAttempts(p.id, 'A4'))[1]).toMatchObject({ correct: true });
  });
});

describe('play days', () => {
  it('on a weekend with "weekdays" the companion says it is a rest day', async () => {
    vi.setSystemTime(new Date(2026, 11, 5, 10, 0)); // Saturday
    const p = await createProfile({
      nickname: 'Kid D',
      avatar: 'lion',
      locale: 'es-ES',
      companion: { name: 'Lumi', hatchedAt: '2026-12-01T00:00:00Z' },
    });
    useApp.setState({ activeProfileId: p.id });
    window.location.hash = `/play/${p.id}`;
    render(<App />);
    useApp.setState({ activeProfileId: p.id });
    expect(await screen.findByText(/Hoy es día de descanso/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Más tiempo/ })).toBeTruthy();
  });
});

const homework: Assignment = {
  v: 1,
  id: 'hw-test',
  title: 'Semana 1',
  message: '¡Ánimo!',
  seed: 'seed1',
  reward: 10,
  createdAt: '2026-12-06T10:00:00Z',
  blocks: [{ id: 'b1', kind: 'exercise', skill: 'A4', count: 5, support: 'adaptive', hints: true }],
};

describe('homework', () => {
  it('a homework link is given to the kid the adult picks', async () => {
    const p = await createProfile({ nickname: 'Kid E', avatar: 'fox', locale: 'es-ES' });
    window.location.hash = `/hw/${encode(homework)}`;
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText('¿Para quién son?')).toBeTruthy();
    expect(screen.getByText('“¡Ánimo!”')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Kid E/ }));
    expect(await screen.findByText(/Kid E los verá en su mapa/)).toBeTruthy();
    const [k] = await listKidAssignments(p.id);
    expect(k).toMatchObject({ kind: 'kid', profileId: p.id, assignment: { id: 'hw-test' } });
  });

  it('a broken link says so', async () => {
    window.location.hash = '/hw/not-a-real-code.0000';
    render(<App />);
    expect(await screen.findByText(/Este enlace no funciona/)).toBeTruthy();
  });

  it('assigned homework shows as a quest on the map, even on a rest day', async () => {
    vi.setSystemTime(new Date(2026, 11, 5, 10, 0)); // Saturday, default play days: weekdays
    const p = await createProfile({
      nickname: 'Kid F',
      avatar: 'owl',
      locale: 'es-ES',
      companion: { name: 'Lumi', hatchedAt: '2026-12-01T00:00:00Z' },
    });
    await assignToKid(homework, p.id);
    useApp.setState({ activeProfileId: p.id });
    window.location.hash = `/play/${p.id}`;
    render(<App />);
    useApp.setState({ activeProfileId: p.id });
    expect(await screen.findByText(/Hoy es día de descanso/)).toBeTruthy();
    expect(await screen.findByText('Deberes: Semana 1')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Empezar/ })).toBeTruthy();
  });
});

describe('phase 4', () => {
  it("the map shows today's quests; the quests screen lists them with the week and family goal", async () => {
    vi.setSystemTime(new Date(2026, 11, 7, 10, 0)); // Monday
    const p = await createProfile({
      nickname: 'Kid G',
      avatar: 'owl',
      locale: 'es-ES',
      companion: { name: 'Lumi', hatchedAt: '2026-12-01T00:00:00Z' },
    });
    useApp.setState({ activeProfileId: p.id });
    window.location.hash = `/play/${p.id}`;
    const user = userEvent.setup();
    render(<App />);
    useApp.setState({ activeProfileId: p.id });
    const strip = await screen.findByRole('button', { name: /Misiones 0\/3/ });
    expect(screen.getByRole('button', { name: /Mi isla/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Álbum/ })).toBeTruthy();
    await user.click(strip);
    expect(await screen.findByText('Misiones de hoy')).toBeTruthy();
    expect(screen.getAllByRole('progressbar')).toHaveLength(3);
    expect(screen.getByText(/Esta semana/)).toBeTruthy();
    expect(await screen.findByText(/Meta de la familia/)).toBeTruthy();
  });

  it('the album shows every sticker spot, and the shop asks before buying', async () => {
    const p = await createProfile({
      nickname: 'Kid H',
      avatar: 'fox',
      locale: 'es-ES',
      companion: { name: 'Lumi', hatchedAt: '2026-12-01T00:00:00Z' },
    });
    useApp.setState({ activeProfileId: p.id });
    window.location.hash = `/play/${p.id}/album`;
    render(<App />);
    useApp.setState({ activeProfileId: p.id });
    expect(await screen.findByText('0 de 210 cromos')).toBeTruthy();
    act(() => {
      window.location.hash = `/play/${p.id}/shop`;
    });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Comprar Flor/ }));
    expect(await screen.findByText(/Te faltan 20 gemas/)).toBeTruthy();
  });
});
