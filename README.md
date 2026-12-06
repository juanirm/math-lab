# Math Lab

A free math app (Spanish/English) for kids filling gaps in number sense, designed with dyscalculia in mind. It has visual strategy games, heavy (but kind) gamification, a free-practice mode, and parent-assigned homework with randomized exercises. It is hosted on GitHub Pages.

Status: **Phase 4 (more gamification)**. Five games (Flash de Puntos, Amigos del 10, Separa y Junta, Puente del Diez, Saltos de Rana), the world map with five islands, Mapa del tesoro, Lo que me cuesta, Laboratorio with ¿Cómo se hace?, daily time and play days; homework built by the parent (on the tablet, or by link and QR code) with results back by link, a progress report per kid, and real-world rewards bought with gems; daily quests, chests, a sticker album, a shop with the companion's wardrobe, house and garden, a troll at the end of each island, a weekly target, companion growth and a family goal. Works on tablets and phones. Next: Phase 5 (Track B: place value and column methods).

- [Product design](docs/DESIGN.md): goals, users, features, games, phases
- [Learning design](docs/LEARNING.md): dyscalculia-first approach, skill ladder, mastery and counting detection, Spain specifics
- [Gamification](docs/GAMIFICATION.md): progress tracking, rewards, world, free mode, guardrails
- [Architecture](docs/ARCHITECTURE.md): stack, problem engine, attempt log, rewards engine, homework links, storage, deploy
- [Decisions](DECISIONS.md)

## Development

Requires Node 22.

```bash
npm install
npm run dev        # http://localhost:5173/math-lab/
npm run ci         # typecheck, lint, i18n check, tests, build (what CI runs)
```

| Script | What it does |
|---|---|
| `npm run typecheck` | `tsc` for the app, for `src/core` (no DOM, no React), and for config files |
| `npm run lint` | ESLint + Prettier check |
| `npm run i18n:check` | Fails if `es` and `en` dictionaries differ in keys or `{{placeholders}}` |
| `npm test` | Vitest (unit + UI flows with fake IndexedDB) |
| `npm run build` | Production build with the service worker into `dist/` |

All family data (profiles, progress) stays in the tablet's IndexedDB. Never commit real names or exported backups.
