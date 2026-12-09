# Math Lab: Family Config by Link, and Progress Export

Status: Draft v0.1 (2026-12-08). Planned for **Phase 11** ([DESIGN §6](DESIGN.md)). Decision record: [decisions/2026-12-08-007-family-config-by-link.md](../decisions/2026-12-08-007-family-config-by-link.md).

> **Built (2026-12-09):** all of it. Phase 11a covered §3–§10: keys, pairing, the config file, publishing, "Probar enlace", fetching and checks. Revisions come from the clock (DECISIONS 2026-12-08-012), and family records never go into backups (2026-12-08-013). Phase 11b covered §11, the progress export, which needs a linked tablet and arrives as a snapshot (2026-12-09-001). It also added signed homework links (2026-12-09-002), backups through the codec (2026-12-09-003) and the CSV zip (2026-12-09-004).

## 1. The problem

The parent wants to set things up from a **desktop computer** (homework, daily time, play days, rewards…) and have the **shared tablet** pick the changes up, without carrying files between devices and without importing anything per kid. Both kids use the same tablet with separate profiles.

The site stays static on GitHub Pages, with no backend and no sign-in.

## 2. The idea in one paragraph

The desktop's parent area becomes the **author** of a single **family config** file. The file is **encrypted** (private) and **signed** (provably from the parent). The parent stores it **wherever they like**: Google Drive, Dropbox, S3, a GitHub Gist, their own server. The tablet is **paired once** by scanning a QR code that carries the file's link and the keys. From then on the tablet reads the link when it opens and applies the config if it's newer and the signature is the parent's. The tablet never signs in and never writes anything back. Going the other way, the parent can **export** the kids' progress from the tablet.

```
 Desktop (author)                     Any https host               Tablet (reader)
 ┌────────────────────┐   upload     ┌──────────────┐   fetch     ┌────────────────────┐
 │ Parent area        │ ───────────▶ │ family.mlab  │ ◀────────── │ on open, ≤ 1×/15min│
 │ edit → sign+encrypt│  (parent's   │ (encrypted,  │  (no login) │ verify → decrypt → │
 │ "Publicar"         │   own tool)  │  signed)     │             │ validate → apply   │
 └─────────┬──────────┘              └──────────────┘             └─────────┬──────────┘
           │  pairing QR (once): link + public key + family key             │
           └────────────────────────────────────────────────────────────────┘
           ◀──── progress export (share sheet / file / link), encrypted ────┘
```

## 3. Roles and keys

| | Author (parent's desktop) | Reader (tablet, or any kid device) |
|---|---|---|
| Holds | **Signing private key** (ECDSA P-256), family encryption key (AES-256-GCM), family ID | Author's **public key**, family encryption key, family ID, the link |
| Can | Create and sign configs; open progress exports | Read and verify configs; encrypt progress exports |
| Cannot | — | Sign a config, so a reader can never forge one, even with dev tools |

- Keys are made with the browser's built-in Web Crypto when the parent turns on **"Configuración familiar"** on the desktop. The private key is stored as a **non-extractable** `CryptoKey` in IndexedDB.
- **Key backup** (DECISIONS 2026-12-08-011): the keys are extractable only while the backup is written, then the signing key is stored non-extractable and the locked backup text is kept beside it. The parent area offers "Guardar copia de las llaves", a file with the keys wrapped by a passphrase (PBKDF2-SHA-256, 600 000 iterations → AES-GCM). With it the parent can move authoring to another computer. Without it, a lost desktop means making new keys and pairing again. The tablet keeps working with its last good config in the meantime.
- There is **one author at a time**. The tablet's parent area stays fully usable (PIN, local homework, reports), but the settings that come from the family config show "Gestionado desde el ordenador" and are read-only there.

## 4. Pairing (once per reader device)

1. **Desktop:** the parent publishes the first config (§6), pastes its link, and presses **"Probar enlace"** (§7). Once the link works, the desktop shows the **pairing QR code**.
2. **Tablet:** in the parent area (behind the PIN), "Vincular con el ordenador" opens the camera (`BarcodeDetector`, available in Chrome on Android) and scans the QR code. Fallback: paste the pairing code as text.
3. **Both screens show the same fingerprint**: 4 emoji derived from the public key (e.g. 🦊🌵🚲🍋). The parent checks they match and confirms on the tablet. That catches a QR code that didn't come from the parent's desktop.
4. **Profile mapping:** the config lists the kids by a family profile ID and nickname. For each one, the tablet asks which local profile it is (or creates it). The mapping is stored, so later configs need no questions.

**Pairing payload** (`mathlab-pair:1:` + base64url JSON, about 300 bytes, fits a QR code easily):
```ts
interface Pairing {
  familyId: string;          // random, 128 bits
  keyId: string;             // which author key pair
  pub: JsonWebKey;           // ECDSA P-256 public key (x, y only)
  enc: string;               // AES-256-GCM family key, base64url
  url: string;               // https link to the config file
}
```
The QR code carries the **encryption key**, so it is shown only on the desktop's parent area screen and never saved as an image. If it leaks, the parent makes new keys and pairs again.

Later, **changing the link** (e.g. the file moved from Dropbox to Drive) needs no new pairing: the parent edits the link in the tablet's parent area. Trust comes from the signature, not from where the file lives.

## 5. The config file

### 5.1 Envelope (what's stored on the host)
```ts
interface FamilyConfigFile {
  app: 'math-lab';
  kind: 'family-config';
  v: 1;
  familyId: string;
  keyId: string;
  rev: number;               // only goes up; one per "Publicar"
  issuedAt: string;          // ISO time
  iv: string;                // AES-GCM nonce, base64url, fresh each time
  ciphertext: string;        // AES-GCM(payload JSON), base64url
  sig: string;               // ECDSA P-256 / SHA-256 over the canonical header + ciphertext
}
```
**Encrypt, then sign**: the signature covers `app, kind, v, familyId, keyId, rev, issuedAt, iv, ciphertext`, serialized in that fixed order. The tablet checks the signature **before** decrypting or parsing anything inside.

The file extension is `.mlab` (it's JSON), so it's easy to recognise in Drive or Dropbox.

### 5.2 Payload (what's inside, after decrypting)
Only **parent-owned settings**:
- **Per kid** (by family profile ID): nickname, avatar, picture password (its salted hash, or none; DECISIONS 2026-12-08-015), language, daily time (15/30/45/60), play days (weekdays/every day), fluency threshold multiplier, default support level, weekly target.
- **Homework**: assignments with their blocks and seeds (the same shape as ARCHITECTURE §5.1) and the kid they're for.
- **Real-world rewards** catalogue.
- **Family**: default subtraction method, session-length nudge.

**Never in the config**: the parent PIN, the birth month and year, pairing or keys, anything the kids earned or did (answers, stars, gems, stickers, companion), URLs or HTML of any kind.

### 5.3 Applying it on the tablet
- **Homework is idempotent by ID.** Assignments that are new get assigned. Assignments that disappeared from the config are withdrawn **only if not started**; started or finished ones stay, with their results.
- Settings replace the local values for the mapped profiles.
- Everything is applied in **one IndexedDB transaction**, so a config is either fully applied or not at all.
- The tablet remembers `rev`, `issuedAt` and when it last checked, and the parent area shows them ("Configuración nº 14, del 8 dic, comprobada hace 3 min").

## 6. Publishing from the desktop

1. The parent edits things in the desktop's parent area as usual.
2. **"Publicar"** builds the payload, increments `rev`, encrypts, signs and **downloads `familia.mlab`**. On Chromium desktops it can **overwrite the same local file** each time (File System Access API), which suits a folder synced by the Drive or Dropbox desktop client: save, and the sync client uploads it.
3. The parent replaces the file on the host **at the same link**:

| Host | How to keep the same link | Notes |
|---|---|---|
| **Google Drive** | "Gestionar versiones → Subir nueva versión", or the Drive desktop client replacing the file | Shared as "Cualquier persona con el enlace". Read through the Drive API with the **app's public API key** (§8). |
| **Dropbox** | Overwrite the file (web or desktop client) | Shared link turned into a direct link (§8). |
| **S3 / R2 / any bucket** | Upload to the same key | Public-read object, plus a bucket CORS rule allowing `GET` from the app's origin. Not a pre-signed URL (they expire). |
| **GitHub Gist / repo** | Edit the same file | The "raw" link without a commit hash. Up to ~5 min of caching. |
| **Own web server** | Overwrite | Must send `Access-Control-Allow-Origin`. |
| OneDrive, iCloud | — | Not supported unless "Probar enlace" passes; their links don't allow apps to read them. |

## 7. "Probar enlace": catching mistakes on the desktop

After uploading, the parent pastes the link and presses "Probar enlace". The desktop fetches it **exactly like the tablet will** (same normalizer, same checks) and reports in plain words:

| Result | Message (sense) |
|---|---|
| ✅ Signature OK, `rev` = the one just published | "Todo bien. La tableta lo recogerá la próxima vez que se abra." |
| ⚠️ Signature OK, older `rev` | "El enlace da una versión anterior: ¿has subido el archivo nuevo? (algunos servicios tardan unos minutos)" |
| ❌ Network error that looks like CORS | "Este servicio no deja que las apps lean el archivo. Mira la ayuda para este servicio." |
| ❌ Got HTML instead of JSON | "Este enlace es una página para ver el archivo, no el archivo." |
| ❌ Not a Math Lab file / other family | "Este archivo no es tu configuración familiar." |

## 8. Fetching a link safely

**Normalizer** (known share links → direct file links):
- **Drive:** `drive.google.com/file/d/<ID>/…` or `…?id=<ID>` → `https://www.googleapis.com/drive/v3/files/<ID>?alt=media&key=<APP_KEY>`. The app's API key is public by nature; it is restricted in Google Cloud to the Drive API and to the app's origin. The key comes from `VITE_DRIVE_API_KEY` at build time; until it is set, Drive links are refused with a clear message (DECISIONS 2026-12-08-014). *Still to verify with a real key:* that a link-shared file can be read this way from the browser.
- **Dropbox:** `www.dropbox.com/scl/fi/…?…&dl=0` → the same link with `dl=1` or `raw=1`, or the `dl.dropboxusercontent.com` host. *To verify:* CORS on the result.
- **GitHub:** `gist.github.com/<user>/<id>` → `gist.githubusercontent.com/<user>/<id>/raw/<file>`; `github.com/…/blob/…` → `raw.githubusercontent.com/…`.
- **Anything else:** used as it is.

**Fetch rules** (the same on desktop and tablet):
- `https:` only. No user or password in the link. No IP addresses, `localhost`, `.local` or private-network names. Link at most 2 000 characters.
- `fetch` with `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`, `cache: 'no-store'`, a **10 s timeout**, and redirects followed only to `https:`.
- The body is read as a stream and **cut off at 256 KB**.
- When: when the app opens and when the parent area opens, at most once every 15 minutes, and never in the middle of a game. Offline or failed: keep the last good config and try again later. The kids never wait for it.

## 9. How the tablet knows it comes from the parent

Checked in this order; any failure stops it, keeps the last good config, and shows a notice in the parent area (never to the kids):

1. Size ≤ 256 KB, valid JSON, exact envelope shape (§5.1); unknown fields rejected.
2. `app`, `kind` and `v` known; `familyId` and `keyId` match the pairing.
3. **Signature valid for the paired public key.** This is the "it comes from the parent" check. The link, the host and who can edit the file don't matter: without the parent's private key a valid file can't be made.
4. `rev` **greater than** the last applied (no rollback to an old file); `issuedAt` not more than a day in the future.
5. Decrypts with the family key (AES-GCM also checks integrity).
6. The payload passes the **strict validator** (§10).
7. Applied in one transaction (§5.3).

A deliberate "go back to an older config" is done on the desktop by publishing it again with a new `rev`.

## 10. One strict validator for everything that comes from outside

The family config, **homework links, results links, backups and progress bundles** all go through one module (`src/codec/`), which:
- builds **new objects from an allow-list** of fields, dropping unknown ones, so `__proto__` and similar names never reach stored data;
- checks types, **numeric bounds** (counts, minutes from {15, 30, 45, 60}, levels), **string lengths** (e.g. nickname ≤ 24, title ≤ 60, message ≤ 280), and known IDs (skills, games, profiles);
- rejects anything with HTML, links or control characters in text fields. Text is only ever rendered as text; `dangerouslySetInnerHTML` stays banned (lint rule);
- caps array sizes (e.g. ≤ 50 assignments, ≤ 12 blocks each, ≤ 30 rewards).

The current checks in `src/core/homework.ts` move there and get stricter. Today they pass through unknown fields and don't cap string lengths.

**Signed homework links (bonus):** once a tablet is paired, homework links made on the desktop are signed with the same key. The tablet's parent area gets an option **"Aceptar solo deberes firmados"** (on by default once paired), so a homework link made by someone else is refused.

**Page security policy:** a `<meta http-equiv="Content-Security-Policy">` with `script-src 'self'`, `object-src 'none'`, `base-uri 'none'`, and `connect-src 'self' https:`. The last one has to stay open to any https host, because the parent chooses the host; the signature (§9) is what protects the data.

## 11. Exporting the kids' progress

In the parent area, **"Exportar progreso"**, for one kid or all, in three formats:

| Format | For | Contents | Encrypted? |
|---|---|---|---|
| **Informe (PDF)** | Reading, printing, school or an assessment | The existing report (LEARNING §6), printed through the browser | No |
| **Hoja de cálculo (CSV)** | Spreadsheets only: the app never opens it, and «Abrir progreso» says so if it is picked | `answers.csv` (date, skill, problem, answer, right?, time, support level, help, "¡Me cuesta!") and `skills.csv` (skill, school year, stars, accuracy, status, flags), zipped | No: the parent area warns that it shows the nickname and answers in plain text |
| **Progreso Math Lab (`.mlab`)** | Seeing the kids' progress on the desktop | Every linked kid's answers, stars, support levels and the last 30 days of play time, as of the export date | **Yes**, with the family key. Needs a linked tablet (DECISIONS 2026-12-09-001) |

- **Getting it off the tablet:** the Android **share sheet** (Web Share with files): "Guardar en Drive", Dropbox, email… or a plain download. Nothing to sign in to.
- **On the desktop:** opening a progress `.mlab` file (in the same «Exportar progreso» card) loads a **read-only snapshot** per kid, labelled "Progreso del 8 dic". The desktop's report and the homework builder's **skill table** (DECISIONS 2026-12-08-003) then show real data, so homework can be chosen from the desktop with the kids' actual progress in view.
- A snapshot never changes anything on the tablet. Newer snapshots replace older ones.
- This is separate from the full **backup** (already built), which remains the way to move or restore the whole tablet.

## 12. What this does not do (on purpose)

- **No automatic results or progress upload** from the tablet: that needs write access, so a sign-in or a token on the kids' device. Progress comes back through the export (§11) and homework results through the existing links.
- **No live sync**: changes reach the tablet the next time it opens (plus up to a few minutes of host caching).
- **No sign-in** anywhere, and no third-party script. The app only contacts the host the parent chose.

If those limits start to hurt, the optional cloud sync of ARCHITECTURE §8 is still possible later.

## 13. Tests

- **Crypto round trip:** sign + encrypt on one side, verify + decrypt on the other; any changed byte (header, IV, ciphertext, signature) is rejected.
- **Wrong family or key ID, lower or equal `rev`, a date in the future, oversized body, HTML instead of JSON**: each rejected with its own parent-facing reason.
- **Validator fuzzing:** random and hostile payloads (`__proto__`, huge numbers, long strings, deep nesting) never throw unhandled errors and never reach storage.
- **Link normalizer** table tests for Drive, Dropbox, Gist and GitHub forms, plus the rejected forms (http, IP literals, localhost, credentials).
- **Apply:** an update is all-or-nothing; withdrawn homework stays if started; mapped profiles only.
- **E2E:** desktop publishes → served by a local test server with CORS → tablet pairs (pasted code) → config applied → second publish picked up → tampered file refused.
