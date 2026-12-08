# 2026-12-08-007 The family config travels as a signed, encrypted file at a link the parent chooses

- **Status:** Accepted
- **Decided:** 2026-12-08
- **Deciders:** both (the parent chose the approach and the "any host" requirement; Claude designed the security)
- **Reversibility:** two-way door (the storage layer keeps room for a cloud sync provider)
- **Supersedes / Superseded by:** none
- **Review by:** 2027-03-08

## Context
The parent wants to set things up (homework, daily time, play days, rewards) from a desktop computer and have the shared tablet pick the changes up, without passing files between devices and without importing anything per kid. Both kids use the same tablet with separate profiles. The site is static on GitHub Pages, with no backend. Design: [docs/FAMILY-SYNC.md](../docs/FAMILY-SYNC.md).

## Options considered
1. **Do nothing**: homework and results by link or QR code for each change (built). Simple, but the parent carries every change by hand.
2. **GitHub family channel**: an encrypted file in a public repo, written with a GitHub token. Free, but tokens on the desktop (and on the tablet for results), awkward for a non-developer.
3. **Firebase two-way sync**: silent sync, results and backups. The most work, a database to look after, the kids' data in Google's database.
4. **Google Drive with Google sign-in on the devices**: private and two-way, but in a browser the access lasts one hour and needs a tap to renew, and it loads Google's script. The parent was not convinced.
5. **Drive with the kids' own Google accounts**: more sign-ins, not fewer; Family Link may block it.
6. **A file shared by link, from any host, paired once by QR code, signed and encrypted** (chosen).
7. Peer-to-peer on the home network: needs a connection server; ruled out.

## Decision
Option 6. The desktop's parent area signs (ECDSA P-256) and encrypts (AES-256-GCM) one family config file. The parent stores it on any https host (Drive, Dropbox, S3, a Gist, their own server). The tablet pairs once by QR code (link, public key, family key), checks an emoji fingerprint, and from then on reads the link on opening and applies only files signed by the parent's key, with a higher revision, that pass the strict validator. The tablet never signs in and never writes back. Progress goes back by export (decision 2026-12-08-008). Phase 11.

## Expected outcome
- **If right:** the parent changes homework or limits on the desktop, uploads one file, and the tablet has it the next time it opens. No per-kid imports, no sign-in on the tablet, nothing private on the host in readable form.
- **Wrong if:** replacing the file on the host at the same link proves too fiddly for the parent; hosts block apps from reading it (CORS) more than expected; or the parent keeps needing results and progress automatically, which this design does not do.

## Consequences
- One author device holds the signing key; it needs a passphrase-protected key backup.
- `connect-src` in the page's security policy has to allow any https host; the signature is what protects the data.
- The tablet's parent area shows settings from the family config as read-only.
- Every import (config, homework and results links, backups, progress) moves to one strict validator, and homework links from a paired desktop get signed.
- Two-way cloud sync stays possible later (ARCHITECTURE §8).

## Review
- TODO on 2027-03-08: Is the parent still publishing from the desktop? Which host, and how fiddly is replacing the file? Has any config been refused, and why? Is two-way sync wanted?

## History
- 2026-12-08: Accepted.
