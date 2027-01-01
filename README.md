# Game Room

[Choose your game](https://mortadha-gaied.github.io/MyGameRoom/) · [Digit Duel](https://mortadha-gaied.github.io/MyGameRoom/?game=digit) · [Fleet Clash](https://mortadha-gaied.github.io/MyGameRoom/?game=fleet) · [Deployments](https://github.com/mortadha-gaied/MyGameRoom/actions/workflows/pages.yml)

Two original browser games in one installable app. Play online with a friend, take turns on the same device, or challenge the computer. Digit Duel also has solo practice. No registration, subscriptions, payment details, API keys or application server are required.

Choose a cover in the game menu. The profile and theme apply to both games. Each game has separate match state and stats. Use the grid icon on either home screen to switch games.

## Fleet Clash

**Quick Battle** starts a 7 × 7 tactical game with four ships against Medium AI. **Create Room**, **Play vs AI** and **Local 2P** open the battle settings. In an online room share the link, QR code or six-character room code. An invitation opens Fleet Clash and joins automatically. Players can also use **Join Room** and enter the code or paste a link. The host begins deployment once both players are present.

### Deploy and fight

Pick a class, then tap a cell to place the ship starting there. Drag from the roster or move a ship already on the board. Ships extend right or down. Rotate changes orientation, cyan shows a legal position and orange marks invalid placement. Ships may touch but cannot overlap. Random fills the grid and Reset clears it. Ready locks the fleet. In local play, pass the device on the private handover screen.

The default 9 × 9 fleet has a Dreadnought (5), Assault Cruiser (4), Shadow Submarine (3), Escort Frigate (3), Patrol Vessel (2) and Interceptor (2). Each section can take one hit.

- First turn is random. Each player takes one action, then control changes even on a hit.
- Tap **Enemy waters** to aim, review the highlighted area and confirm. Switch to **My fleet** to see incoming damage or use defensive abilities.
- A dot marks a miss, a cross marks a hit, and a flame marks a destroyed ship. A shield means the hit was absorbed. A plus marks a repaired section. Blocked and repaired cells can be attacked again. Area attacks skip resolved cells and cannot cross the edge.
- Easy highlights cells next to hits. Medium suggests continuations of aligned hits. Hard hides these hints. The hints use public marks only.
- Destroy all enemy ships to win. After verification, switch between both fleets to inspect each side’s battle report. Request a rematch or play the next battle in a series.

### Battle rules

Standard Battle allows one free shot per turn. Tactical Battle adds energy and abilities. The default starting reserve is 3 energy, plus 1 at the start of every own turn, capped at 8. An ability replaces the attack. Cooldowns count subsequent turns belonging to the player who used the ability.

| Ability | Cost | Cooldown | Uses per battle | Effect |
| --- | ---: | ---: | --- | --- |
| Sonar Scan | 2 | 1 | Unlimited | Counts intact sections in a 3 × 3 area without identifying their positions. |
| Torpedo | 3 | 1 | Unlimited | Strikes three consecutive cells rightward or downward. |
| Cluster Strike | 5 | 2 | 2 | Strikes the center and its four orthogonal neighbors. |
| Energy Shield | 3 | 2 | Unlimited | Blocks the next damaging hit on one surviving ship. Expires after two enemy turns. |
| Recon Drone | 2 | 0 | Unlimited | Reports whether a row or column contains any intact sections. |
| Emergency Repair | 4 | 1 | 2 | Restores a hit on a surviving ship and announces that coordinate. |

Expand **Custom battle** to choose any nonempty subset of the six ship classes, turn duration, and best of 1, 3 or 5. Grid sizes are 7, 9 and 12. For tactical games, choose starting energy, income, capacity, available abilities, costs, cooldowns and limits. Zero uses in a ruleset means unlimited. The optional timer fires a random valid shot at expiry. The acting device drives the timer. Recovery starts a fresh turn timer, and temporary disconnections never count as losses.

Easy AI samples unexplored cells and occasionally uses a legal ability. Medium pursues nearby hits and likely ship orientation. Hard scores possible remaining placements, weights scan results, and considers multi-cell damage, energy, shields and repairs. AI selection takes the public battle record and its own fleet. It receives no opposing fleet layout.

Fleet statistics include wins, accuracy, ships sunk, favorite ability, longest winning streak and average duration. Accuracy counts individual shots, including each unresolved section of a multi-cell attack. Finishing battles unlocks optional paint, ocean, title, emblem and reticle styles in Settings. They confer no gameplay advantage. Settings also control synthesized sound effects, vibration, animation intensity and reduced motion. No background music is included.

## Digit Duel

1. Tap the player avatar to set an optional nickname. Choose **Create Room** and share the invitation with one friend. Keep the lobby open while they join. They can scan the QR code, open the link, or paste the link or code into **Join Room**.
2. Each player chooses four different digits. A secret or guess can contain a zero after the first position. Confirming a secret locks it for the entire match.
3. Enter your guess on the keypad. Both players lock guesses before either device sends the digits.
4. Read the grouped dots separately from the guess. A green dot with a solid center means the digit and position match. An orange dash means the digit belongs elsewhere. A gray ring means it is absent. Dot order gives no positional information.
5. Four exact matches win. Two correct guesses in the same round give a draw. Review the full history or request a rematch in the same room.

For example, guessing **1537** against **5831** gives one exact match, two misplaced digits and one absent digit.

Solo mode generates a random secret. Local 2P uses handover screens and private entries on one device. The AI starts with 4,536 valid possibilities. Medium chooses a remaining candidate, Easy sometimes explores with only the last clue, and Hard samples guesses to minimize the expected remaining pool. The AI receives only its own prior guesses and clues.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the Vite URL under `/MyGameRoom/`. Use HTTPS or localhost for Web Crypto, clipboard access and service workers. For testing phones, use the HTTPS Pages site. The development server does not register the service worker.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check the TypeScript source with ESLint |
| `npm run typecheck` | Check TypeScript without emitting code |
| `npm test` | Run Vitest game, AI, storage, invitation and protocol tests |
| `npm run build` | Build both games and the versioned offline cache in `dist/` |
| `npm run preview` | Serve the production build locally |
| `node scripts/art.mjs` | Recreate the pixel landscapes and app icons |

### Browser tests

```sh
npm run build
npx playwright install chromium webkit
npm run test:e2e
npm run test:e2e -- --browser=webkit
```

Playwright starts the preview server on port 4173 or reuses one. The default tests disconnect the browser after installation, exercise the picker, keypad, fleet placement, AI, settings, saved state and local handovers. The public PeerJS tests are opt-in. They use isolated Chromium contexts to test invitations, room occupancy, recovery, match verification and rematches. Run them sequentially since both games test the system clipboard.

```powershell
$env:LIVE_PEER='1'
npm run test:e2e -- --workers=1
```

On macOS or Linux use `LIVE_PEER=1 npm run test:e2e -- --workers=1`. Set `E2E_URL` to a deployed URL ending with a slash to run against Pages. CI runs the deterministic game tests independently of public signaling.

For a device check, host a game on Wi-Fi and scan the invitation from a phone using cellular data. Refresh one tab after a locked guess or between fleet attacks, finish a match, and try a rematch. Test the installed games in airplane mode as well. Desktop browser automation cannot verify hardware vibration, mobile suspension or every carrier network.

## Architecture and trust

- `src/main.tsx` and `src/Hub.tsx` select either game through a query parameter. Existing Digit Duel links with only a room code still work. Fleet links add `game=fleet`. No server-side rewrites are needed.
- `src/multiplayer/transport.ts` manages PeerJS, two-seat reservations, versioned handshakes, ordered messages, heartbeats and reconnection. Separate PeerJS ID prefixes isolate the two games.
- `src/fleet/rules.ts` handles placement, targeting and configuration. `engine.ts` enforces energy, damage, turns and replay. `protocol.ts` handles hidden state and verification. `ai.ts`, `useFleet.ts`, `stats.ts` and the visual components separate decisions, browser state, persistence and rendering.
- Digit Duel uses `src/game/` for scoring, AI, commitments and offline rounds. The Digit Duel adapter, protocol and match state live in `src/multiplayer/`. Screens, hooks, shared types, assets, utilities and persistence have separate directories under `src/`.
- React, TypeScript, Vite and Tailwind CSS build the static app. The cover illustrations were generated for this project. Game boards and ship silhouettes use CSS and SVG. Fontsource provides local fonts. Interface icons use Lucide. Short game effects use Web Audio.

### Match verification

The room host reserves a random peer ID using the public PeerJS service. A public STUN server assists address discovery. Ordered WebRTC data channels carry gameplay directly between devices. A new visitor cannot replace the reserved second seat. Share invitations only with trusted players since direct connections can expose network addresses.

Digit Duel exchanges salted SHA-256 commitments before play. Locks contain no digits. Both players must lock before guesses are sent. Each device scores the incoming guess locally and sends aggregate counts. After a terminal round each device checks the revealed secret and salt and recomputes its received clues.

Fleet Clash exchanges salted SHA-256 commitments to the initial placements. The first turn comes from combining bits of both digests. A match ID, turn number, action ID and per-sender sequence identify each order and report. Defenders resolve attacks locally. Normal play transmits only orders and public reports. A shield order hides its chosen ship. At battle end, peers reveal their original fleets, salts and private shield choices. Each device checks the digest and replays the action log to verify targeting, damage, scans, ability costs, limits, cooldowns and the winner. Both must acknowledge verification before a result counts. Rematches create a new match ID and fresh commitments.

These are casual games. A modified browser can withhold a move, exploit local information, use a solver or abandon a match. Verification can detect inconsistent reveals and results but cannot guarantee honest play. Timers have no trusted server clock. Anyone with device access could inspect browser storage or memory.

### Recovery and network limits

Each tab stores its active game and ordered outgoing messages in session storage. Heartbeats run every four seconds. On interruption the client tries to reconnect with backoff and exchanges sequence offsets to replay missing packets. Refresh the same tab to resume. Closing the tab, clearing site data, prolonged mobile suspension or losing a reserved peer ID may prevent recovery.

If joining fails, check the code, keep both apps visible, retry or create another room. A restrictive NAT, corporate firewall, VPN, carrier policy or unavailable signaling service can prevent direct connections. Try another network. No paid relay, TURN service or backend is configured.

Preferences and personal statistics remain in local storage. Completed games count for the device owner or Player 1 in local play. Invalid and unfinished matches are excluded. Clearing browser data resets this information.

## Install and deploy

Visit the hosted game picker once online to cache both games, their scripts, fonts and artwork. On Android Chrome select Install app or Add to Home screen. On iPhone Safari choose Share and Add to Home Screen. The standalone app opens the game picker. AI, local games and solo practice work offline. Online rooms need internet access. If a previous installation still shows Digit Duel alone, close all old tabs and reopen the site after the update downloads.

In **Settings → Pages**, select **GitHub Actions**. The [workflow](.github/workflows/pages.yml) installs dependencies, lints, checks types, runs Vitest and builds both games on main pushes and pull requests. Successful main builds deploy with GitHub’s built-in workflow identity. No custom API secrets are needed.

Vite defaults to `/MyGameRoom/`. CI derives `PAGES_BASE` from the repository name. For root hosting set `PAGES_BASE=/` at build time. The manifest uses relative scope. The service worker caches only same-scope static resources and keeps its existing cache namespace for upgrades.
