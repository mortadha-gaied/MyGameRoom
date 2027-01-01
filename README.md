# Digit Duel

[Play Digit Duel](https://mortadha-gaied.github.io/MyGameRoom/) · [Deployment runs](https://github.com/mortadha-gaied/MyGameRoom/actions/workflows/pages.yml)

A two-player, four-digit codebreaking game with simultaneous guesses. Play on separate phones using a room link, six-character code or QR code. Solo practice, three AI difficulties and local pass-and-play work offline after the first online load.

The app runs entirely in the browser. It uses React, TypeScript, Vite, Tailwind CSS, PeerJS, WebRTC and Web Crypto. Hosting uses GitHub Pages. No accounts, application server, API keys, database or payment credentials are required.

## How to play

1. Tap the player avatar to set an optional nickname. Choose **Create Room** and share the invitation with one friend. Keep the lobby open while they join. They can scan the QR code, open the link, or paste the link or code into **Join Room**.
2. Each player chooses four different digits. A secret or guess can contain a zero after the first position. Confirming a secret locks it for the entire match.
3. Enter your guess on the keypad. Both players lock guesses before either device sends the digits.
4. Read the grouped dots separately from the guess. A green dot with a solid center means the digit and position match. An orange dash means the digit belongs elsewhere. A gray ring means it is absent. Dot order gives no positional information.
5. Four exact matches win. Two correct guesses in the same round give a draw. Review the full history or request a rematch in the same room.

For example, guessing **1537** against **5831** gives one exact match, two misplaced digits and one absent digit.

Solo mode generates a random secret. Local 2P uses handover screens and private entries on one device. The AI starts with 4,536 valid possibilities. Medium chooses a remaining candidate, Easy sometimes explores with only the last clue, and Hard samples guesses to minimize the expected remaining pool. The AI receives only its own prior guesses and clues.

## Development

Use Node.js 24 and npm. From the repository root run the following commands.

```sh
npm ci
npm run dev
```

Open the Vite URL under `/MyGameRoom/`. Web Crypto and service workers require HTTPS or localhost. Plain HTTP on a LAN IP is unsuitable for testing these features on a second phone. The hosted Pages site works for device testing.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check source files with ESLint |
| `npm run typecheck` | Check TypeScript without emitting code |
| `npm test` | Run the Vitest rules, AI, storage, commitment and protocol tests |
| `npm run build` | Build the static site and versioned service worker into `dist/` |
| `npm run preview` | Serve a production build locally |
| `node scripts/art.mjs` | Recreate the original pixel landscapes and PWA icons |

The development server does not register a service worker. Test offline behavior against the production preview.

### Browser tests

Build first. Playwright starts a preview server on port 4173 or reuses a running one.

```sh
npm run build
npx playwright install chromium webkit
npm run test:e2e
npm run test:e2e -- --browser=webkit
```

The default browser test installs the offline shell, disables the network and exercises input validation, local preferences, solo, AI, pass-and-play and saved state. Opt in to the public PeerJS test using `LIVE_PEER=1`. It creates isolated browser contexts, rejects a third player, refreshes both participants during a game, checks grouped clues, verifies a draw and completes a rematch. It needs WebRTC support. Use Chromium for this test.

```powershell
$env:LIVE_PEER='1'
npm run test:e2e
```

On macOS or Linux use `LIVE_PEER=1 npm run test:e2e`. Set `E2E_URL` to a deployed URL ending with a slash to test that installation. CI keeps the checks independent of signaling availability.

To check phones, create a room on Wi-Fi, join via QR from a phone on cellular data, lock different secrets, refresh one phone after locking a guess, then complete the round and request a rematch. Also check the installed app in airplane mode.

## Architecture and trust

- `src/game/` contains number validation, scoring, AI search, offline rounds and commitments.
- `src/multiplayer/protocol.ts` validates versioned greetings, control messages and ordered game moves. `match.ts` implements the two symmetric game state machines. `room.ts` handles PeerJS transport, seat reservations, timeouts, heartbeats and recovery.
- `src/hooks/` coordinates UI state and storage. `src/services/` contains local persistence and the service worker template. `src/utils/` handles invitation links. The reusable controls, screens, sprites and shared types live in `components/`, `pages/`, `assets/` and `types/` under `src/`.
- `tests/` covers the logic with Vitest. `e2e/` contains the browser scenarios.

The host reserves a random room ID on the public PeerJS signaling service. An invitation includes only the code. An accepted guest holds the second seat for that session. Signaling negotiates the connection. Gameplay travels through an ordered WebRTC data channel. A public STUN endpoint helps discover network addresses. No TURN relay is configured. As with other direct connections, peers may learn network addresses. Share invitations only with trusted players.

Each player generates a fresh 128-bit salt and commits to a SHA-256 digest over a version tag, match ID, digits and salt. Both commitments arrive before play. Locks carry no digits. After both locks, each device sends its guess and scores the incoming guess against its own secret. Scores contain aggregate counts. Only a terminal round triggers a reveal. Each side checks the digest and recomputes every clue received before acknowledging the result. Inconsistency invalidates the match. Rematches require both votes and clear the board, secrets and commitments under a new match ID.

This is a casual game for friends. Commitments detect inconsistent reveals and feedback. A modified client can still refuse to finish, disconnect, or consult a solver. Local device access can expose browser memory and stored data.

### Connectivity and recovery

The app sends heartbeats every four seconds, checks for silence and retries dropped connections with backoff. It stores the current game and outgoing move log in session storage. On reconnection each side reports its last received sequence number, replays missing moves, and ignores duplicates. Match and round identifiers prevent stale moves from entering a new round. Refresh the same tab to resume. Closing a tab, clearing site data or extended mobile suspension can end the session.

If a connection fails, confirm the code, keep both tabs visible and try another network. Restrictive NAT, corporate firewalls, VPNs, carrier policies or signaling outages can prevent a direct connection. Retry, abandon the match or create a new room. No paid fallback is used.

Preferences and statistics stay in local storage. Completed matches count from the device owner's perspective, using Player 1 in local games. Solo wins also count. Abandoned or invalid matches do not count. The browser may clear this data in private mode.

## Installation and deployment

Visit once while online to cache the production shell, scripts, local fonts and artwork. On Android Chrome choose **Install app** or **Add to Home screen** from the browser menu. On iPhone use Safari’s Share menu and **Add to Home Screen**. Vibration depends on device support. Online rooms require internet access.

The Pages source is **GitHub Actions** in **Settings → Pages**. The [workflow](.github/workflows/pages.yml) runs npm ci, lint, type checks, unit tests and a production build on pushes and pull requests to main. Successful main pushes deploy the static artifact with GitHub's built-in workflow identity. No custom repository secrets are needed.

Vite defaults to `/MyGameRoom/`. CI derives `PAGES_BASE` from the repository name. For root hosting set `PAGES_BASE=/` at build time. The manifest and service worker use relative scope, and invite URLs use the current origin and pathname with a room query parameter. The application requires no server-side route rewriting. A new offline cache activates after old app tabs close.

Game sprites, logo, landscapes and icons are original to this project. Space Grotesk and Press Start 2P are bundled locally through Fontsource. Interface symbols use Lucide.
