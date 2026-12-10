# Math Lab

A free math app (Spanish/English) for kids filling gaps in number sense, designed with dyscalculia in mind. It has visual strategy games, heavy (but kind) gamification, a free-practice mode, and parent-assigned homework with randomized exercises. It is hosted on GitHub Pages.

Status: **Phase 10 (Track G: measurement)**. Eighteen games (Flash de Puntos, Amigos del 10, Separa y Junta, Puente del Diez, Saltos de Rana, Tienda de Bloques, ¿Dónde Cae?, Huerto de Filas, Tablas con Truco, El Reparto, El Mercadillo, La Vuelta, La Torre del Reloj, ¿Cuánto Falta?, El Lápiz Mágico, La Ciudad de las Formas, El Taller, La Cocina) on eight seas of islands: Mar del Diez (Track A), Mar de las Decenas (Track B: tens and units, the number line to 100, bridging a decade, compensation, and column sums and subtractions with carrying and borrowing), Mar de las Tablas (Track C: equal groups, arrays, every table from one already known, splitting arrays, and exact division up to the Spanish casita), Mar del Mercado (Track D: counting coins and notes, paying exactly, euros and cents, and the change by counting up), Mar de las Horas (Track E: reading and setting the clock to five minutes, and how long things take), and Mar de las Líneas and Mar de los Polígonos (Track F: kinds of line, parallel and perpendicular lines, angles, polygons, triangles and quadrilaterals), and Mar de las Medidas (Track G: the ruler, choosing the unit, the jug and the balance, changing units, and how much more). The help in every game moves one step per tap. Mapa del tesoro, Lo que me cuesta, Laboratorio with ¿Cómo se hace? (also in columns, and for × and ÷), daily time and play days; homework built by the parent (on the tablet, or by link and QR code) with results back by link, a progress report per kid, and real-world rewards bought with gems; daily quests, chests, a sticker album, a shop with the companion's wardrobe, house and garden, a troll at the end of each island, a weekly target, companion growth and a family goal. Works on tablets and phones.

- [Product design](docs/DESIGN.md): goals, users, features, games, phases
- [Learning design](docs/LEARNING.md): dyscalculia-first approach, skill ladder, mastery and counting detection, Spain specifics
- [Gamification](docs/GAMIFICATION.md): progress tracking, rewards, world, free mode, guardrails
- [Architecture](docs/ARCHITECTURE.md): stack, problem engine, attempt log, rewards engine, homework links, storage, deploy
- [Family config and progress export](docs/FAMILY-SYNC.md): the desktop sets things up, the tablet picks them up by a signed link (Phase 11)
- [Decisions](DECISIONS.md)

## Disclaimer

Math Lab is a personal family project, shared free of charge in the hope that it is useful. It is provided **"as is", without warranty of any kind**, express or implied, including fitness for a particular purpose. **The author accepts no liability** for any loss or damage arising from its use, including lost progress or data, problems with devices, with files or with the services you choose to use with it (Google Drive, Dropbox, S3…), or learning outcomes.

- **Not a diagnosis.** The "counting suspected" flags and the progress report are hints for parents, not a diagnosis of dyscalculia or any other learning difficulty. If you are worried, consult a qualified professional (in Spain, the school's *orientador/a* or a specialist).
- **Not a substitute** for school or a teacher.
- **Your data, your responsibility.** Data stays on your device. You choose where to keep backups, exported files and the family config, which can contain information about your children.
- **Adult supervision.** An adult should supervise children's use of the app and of the device.

Using Math Lab means accepting these terms. The same notice is in the app's parent guide (*Guía para padres → Aviso legal*).

## License

[MIT](LICENSE): free to use, copy, modify and share, with the copyright notice kept. The license includes the same "as is", no-warranty and no-liability terms.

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
