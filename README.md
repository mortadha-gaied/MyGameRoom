# Duel Arena

[Choose your game](https://mortadha-gaied.github.io/MyGameRoom/) · [Digit Duel](https://mortadha-gaied.github.io/MyGameRoom/?game=digit) · [Fleet Clash](https://mortadha-gaied.github.io/MyGameRoom/?game=fleet) · [Higher or Lower](https://mortadha-gaied.github.io/MyGameRoom/?game=higher) · [Four in a Row](https://mortadha-gaied.github.io/MyGameRoom/?game=four) · [Lava Rescue](https://mortadha-gaied.github.io/MyGameRoom/?game=lava) · [Penalty Duel](https://mortadha-gaied.github.io/MyGameRoom/?game=penalty) · [Deployments](https://github.com/mortadha-gaied/MyGameRoom/actions/workflows/pages.yml)

Six browser games in one installable app. Play online with a friend, take turns on the same device, or challenge the computer. Penalty Duel, Lava Rescue and both number games also have solo practice. No registration, subscriptions, payment details, API keys or application server are required.

Choose a cover in the game menu. Games share your profile. Four in a Row, Lava Rescue and Penalty Duel save their own cosmetic settings. Each game has separate match state and stats. Use the grid icon on any game’s home screen to switch games.

## Penalty Duel

Pick **Create Room** to host or **Join Room** to enter a code. Invitations also work by link or QR code. Choose a club, check its outfield and goalkeeper kits, then confirm. The host sets the format. Each player can choose a different stadium, language and audio preferences. You can play for the same club. The two athletes wear different outfield and keeper kits, and your nickname appears beside your role.

- Tap one of the five targets inside the goal. The green reticle is for shooting and the blue shield is for defending. Tap another target to change your mind before confirming. Both players face the goal from the penalty spot, including in Arabic.
- Matching choices always mean a save. Every other pairing scores a goal. The animation shows the decision after the game has resolved both choices. In local play, hand over the device only when the privacy screen appears.
- The first kicker is chosen at random. Teams switch roles after each kick. Quick, Classic and Extended give each side 3, 5 and 10 attempts respectively. The shootout ends early if the trailing team cannot catch up. Ties continue in pairs of kicks until one team leads after both have kicked.
- Each rematch alternates the first kicker. A best of three ends at two shootout wins. The summary includes a full direction log and the shooting and save rates for both teams. Local stats belong to Player 1. Practice plays against a random coach and leaves stats unchanged.
- Easy chooses uniformly. Medium looks at how often the opponent picked each direction in the same role. Hard adds recency and looks for repeated sequences. The predictor receives completed attempts only.

[teams.ts](src/penalty/teams.ts) defines all 33 clubs, original shields, kit palettes and patterns. The custom EST shield has three gold stars above and four below. These fan designs use no official crest or kit artwork. [Player.tsx](src/penalty/Player.tsx) draws the articulated SVG athletes. [motion.ts](src/penalty/motion.ts) drives the run-up, dives, ball, net and camera. The original cover and stadium illustrations were generated for this project and optimized as WebP. The crowd is an original Sound effect mixed with live Web Audio effects. All assets ship with the offline cache.

## Lava Rescue

Rescue a pet by guessing a hidden word. Choose **Solo practice**, **Play vs AI**, **Two on one device** or **Create Room**. To play online, share the invitation link, QR code or room code. Each player can select a different pet, color, accessory and environment. On a phone, tap either player card to view their pet. The paw badge identifies the player using the keyboard. Larger screens show both swings.

The host sets the word language independently of the menu language. Check the shared rules above the secret word entry before locking your word. Choose a suggestion or type a single word. In local play, keep the screen private until you see the handover prompt.

| Preset | Letters | Mistakes allowed |
| --- | ---: | ---: |
| Easy | 4–6 | 8 |
| Normal | 5–9 | 6 |
| Hard | 7–12 | 5 |
| Extreme | 8–15 | 4 |
| Custom | 3–15 | 4–8 |

- Select a letter, then confirm. In a duel, the two guesses resolve together. One hit reveals all matching positions. Each miss costs one life and lowers the swing by one equal step. A confirmed letter cannot be reused.
- Complete the word or outlast your opponent to win. Two terminal events on the same turn produce a draw, including a solve against a final miss. Draws award no points. A best of 3, 5 or 7 ends when a player has 2, 3 or 4 wins. Both players can continue in the same room.
- Hints start off in competitive modes. When enabled, each player can remove two unused incorrect letters once per game. An optional 15, 30 or 60 second clock confirms a random unused letter at expiry. A handover starts the receiving player's timer only after they confirm they are ready. Reloading or reconnecting starts a fresh timer.
- Categories guide human word choices on trust. The device checks the alphabet and length. Solo and computer play require a matching dictionary entry. Widen the range or disable categories if there are no suggestions. The original multilingual list in [bank.ts](src/lava/bank.ts) is dedicated to the public domain under CC0 1.0. It is a compact game vocabulary, not an exhaustive dictionary.
- Easy AI samples unused letters. Medium weighs language frequencies and visible patterns. Hard groups matching dictionary entries by the positions a guess would reveal, then weighs the information gained and chance of a hit. It falls back to letter frequency when no candidates fit. The solver only receives the rules, length, previous feedback and eliminated letters.

### Spelling and direction

Words are stored in Unicode NFC. Spaces within a word, digits, punctuation and unsupported letters are rejected. The final reveal preserves spelling and case.

- English accepts A through Z irrespective of case.
- French also accepts accented letters and ligatures. A base-letter guess reveals the accented glyph in its original position. Œ uses O and Æ uses A. Each occupies one slot.
- Arabic slots and keys run right to left even in an English or French interface. Short vowel marks, tanwin, shadda, sukun and superscript alef stay with the preceding letter and add no slots. أ إ آ ٱ match ا, ؤ matches و, and ئ ى match ي. ة and ء each have a separate key. Tatweel is excluded.

### Art and implementation

The original WebP cover and five painted backgrounds in `public/lava*.webp` were generated for this game. [Pet.tsx](src/lava/Pet.tsx) and [Scene.tsx](src/lava/Scene.tsx) draw layered SVG characters, expressions, swings, pots, liquid and particles. Both an in-game setting and the browser's reduced-motion preference disable movement. Game effects use the shared Web Audio synthesizer. No external asset or dictionary service is needed.

[words.ts](src/lava/words.ts) contains validation and the solver, [engine.ts](src/lava/engine.ts) resolves turns and series, and [online.ts](src/lava/online.ts) plugs into the common transport. [useLava.ts](src/lava/useLava.ts) coordinates interaction, saved state, timers, statistics and reconnection.

## Four in a Row

Tap a column or use the keyboard to drop a token. The lowest available space fills first. Make a line horizontally, vertically or diagonally. The white ring marks the last move. After a round, **Review moves** steps through the board without changing the result.

- **Classic** has 7 columns and 6 rows. **Quick** has 5 of each. Both need four in a line. **Grand** has 9 columns and 7 rows and needs five.
- **Custom battle** allows 4–10 columns, 4–8 rows and a target of 3–6, capped at the shorter dimension. The first player is random unless you select a starter. The next round or rematch swaps the starter.
- Choose a single match or best of 3, 5 or 7. The first to 1, 2, 3 or 4 wins takes the series. A full board without a line is a draw. Neither side scores and another round is available.
- The optional 15, 30 or 60 second clock warns at five seconds. At zero, the acting device drops into the open column nearest the center, choosing the left column for ties. A reconnect starts a fresh timer. The clock runs independently of animations.
- **Play vs AI** runs in a Web Worker. Easy chooses a legal column at random. Medium checks for a win or a block, then evaluates open lines and center control. Hard uses iterative deepening minimax with alpha-beta pruning, up to ten plies within a short time budget. It sees only the public game.
- **Two on one device** and the computer work offline once the app is cached. Choose **Create Room** to share a link, QR code or room code. Both players confirm the next round or rematch in the same room.
- **Customize** offers five boards and five token finishes. Add diamond and plus symbols to distinguish the two players without relying on color. Appearance is local to each browser. Settings also control motion, sound and vibration. Statistics count completed rounds from your side, or Player 1 in local play.

## Higher or Lower

Choose a preset or **Custom** for any length from 1 through 9. Quick uses 2 digits, Easy 3, Normal 4, Hard 6 and Extreme 9. The valid range appears before play. For example, a four-digit secret must be between 1000 and 9999. Repeats are allowed. Zero cannot be the first digit. The host sets the length and optional range assistance for both players.

Pick a secret on the keypad or generate one with **Random number**. Use the eye to hide or reveal your input, then lock the number. Each device keeps its own secret. Enter guesses independently. When both players lock a guess, the devices exchange guesses and compute feedback. An up arrow means the secret is higher, a down arrow means it is lower, and a check means correct. A simultaneous solve is a draw.

Use the history tabs to see completed rounds. Assistance narrows the bounds after each clue without picking the next number. A match report includes both secrets, history, round count, time from both players being ready, and personal results. A rematch retains the settings. The lobby button returns to the game's setup screen.

Play online with a friend, pass one device between players, play solo against a random target or race the computer. AI difficulty is independent of the digit preset. Easy samples uniformly from the remaining interval, Medium samples near its center, and Hard uses binary search. Only previous guesses and comparisons inform the AI.

## Fleet Clash

**Quick Battle** starts a 7 × 7 tactical game with four ships against Medium AI. **Create Room**, **Play vs AI** and **Local 2P** open the battle settings. In an online room share the link, QR code or six-character room code. An invitation opens Fleet Clash and joins automatically. Players can also use **Join Room** and enter the code or paste a link. The host begins deployment once both players are present.

### Deploy and fight

Pick a class, then tap a cell to place the ship starting there. Drag from the roster or move a ship already on the board. Ships extend right or down. Rotate changes orientation, cyan shows a legal position and orange marks invalid placement. Ships may touch but cannot overlap. Random fills the grid and Reset clears it. Ready locks the fleet. In local play, pass the device on the private handover screen.

The default 9 × 9 fleet has a Dreadnought (5), Assault Cruiser (4), Shadow Submarine (3), Escort Frigate (3), Patrol Vessel (2) and Interceptor (2). Each section can take one hit.

- First turn is random. Take one action per turn. A hit alone gives no extra turn.
- The board shows **Enemy Fleet** for aiming and **My Fleet** while defending. An incoming shot briefly highlights every affected coordinate. The two tabs override automatic switching until the next action. Choosing a mine switches to your own grid. A manual switch preserves a pending selection.
- A dot marks a miss, a cross marks a hit and a flame marks a destroyed ship. A spiked marker is your hidden mine. A bomb marks a detonated mine. Each resolved cell is ineligible for further attacks.
- Easy highlights cells next to hits. Medium suggests continuations of aligned hits. Hard hides these hints. The hints use public marks only.
- Destroy all enemy ships to win. After verification, switch between both fleets to inspect each side’s battle report. Request a rematch or play the next battle in a series.

### Battle rules

Standard gives each player a free single shot per turn. Tactical adds four special abilities. Both players have the same rules. By default, each starts with 3 energy and gains 1 at the start of a normal turn, up to 8. An ability replaces the shot and costs energy once. Defaults and limits live in [src/fleet/rules.ts](src/fleet/rules.ts).

| Ability | Cost | Action |
| --- | ---: | --- |
| Radar | 2 | Count intact sections in a 3 × 3 area clipped at the edges. Mines do not count. The center keeps the latest number. A dashed amber ring indicates a later hit within the area. The log keeps all readings. |
| Line Strike | 5 | Preview an entire horizontal row and attack all unresolved cells. |
| Bomb Fire | 4 | Select any five distinct unresolved cells. Tap again to deselect. If fewer than five remain, select all of them. |
| Sea Mine | 3 | Place a private mine in untouched open water on your own board. Each side may have two active mines. |

A mine explodes once and does no ship damage. Each attack that triggers one or more mines grants their owner one extra turn after their next normal action. That second turn earns no energy. If a counter-mine triggers during an earned pair, the current pair finishes first. All shots, losses and mine effects resolve together. Victory takes precedence over any further turns.

Expand **Custom battle** to choose any nonempty subset of the six ship classes, turn duration, and best of 1, 3 or 5. Grid sizes are 7, 9 and 12. For tactical games, choose starting energy, income, capacity, available abilities, costs, cooldowns and limits. Zero uses in a ruleset means unlimited. The optional timer fires a random valid shot at expiry. The acting device drives the timer. Recovery starts a fresh turn timer, and temporary disconnections never count as losses.

Easy AI samples unexplored cells and occasionally uses a legal ability. Medium pursues nearby hits and likely ship orientation. Hard scores possible remaining placements, weights scan results, and considers multi-cell damage, energy and mine placement. AI selection takes the public battle record and its own fleet. It uses no opposing fleet layout or hidden mine locations.

Fleet statistics include wins, accuracy, ships sunk, favorite ability, longest winning streak and average duration. Accuracy counts individual shots, including each unresolved section of a multi-cell attack. Finishing battles unlocks optional paint, ocean, title, emblem and reticle styles in Settings. They confer no gameplay advantage. Settings also control synthesized sound effects, vibration, animation intensity and reduced motion. No background music is included.

## Digit Duel

1. Tap the player avatar to set an optional nickname. Choose **Create Room** and share the invitation with one friend. Keep the lobby open while they join. They can scan the QR code, open the link, or paste the link or code into **Join Room**.
2. Each player chooses four different digits. A secret or guess can contain a zero after the first position. Confirming a secret locks it for the entire match.
3. Enter your guess on the keypad. Both players lock guesses before either device sends the digits.
4. Read the grouped dots separately from the guess. A green dot with a solid center means the digit and position match. An orange dash means the digit belongs elsewhere. A gray ring means it is absent. Dot order gives no positional information.
5. Four exact matches win. Two correct guesses in the same round give a draw. Review the full history or request a rematch in the same room.

For example, guessing **1537** against **5831** gives one exact match, two misplaced digits and one absent digit.

Solo mode generates a random secret. Local 2P uses handover screens and private entries on one device. The AI starts with 4,536 valid possibilities. Medium chooses a remaining candidate, Easy sometimes explores with only the last clue, and Hard samples guesses to minimize the expected remaining pool. The AI receives only its own prior guesses and clues.

## Languages and accessibility

Choose a flag at the top of any game screen or in Settings. The UK flag selects English, the French flag selects French and the Tunisian flag selects Tunisian Arabic. The highlighted flag shows the current language. Switching languages keeps your connection and match in progress. Each browser stores its own preference under `arena-language`. Room messages contain game identifiers and values. The protocol never negotiates an interface language.

- [src/locales/en.json](src/locales/en.json) is the English master.
- [src/locales/fr.json](src/locales/fr.json) contains the French interface.
- [src/locales/ar.json](src/locales/ar.json) contains all Tunisian Arabic (Derja) copy. Edit this file directly to correct wording, keeping keys and double-brace parameters intact.

[src/i18n.tsx](src/i18n.tsx) loads the catalogs with Vite, selects plural forms using `Intl.PluralRules`, interpolates values and falls back to English. Each language supplies its own name and document direction. Arabic uses a bundled Noto Sans Arabic font. Coordinates, room codes, guesses and keypads stay left-to-right. Under Fleet Clash settings choose **Reduce motion** or set animation intensity to Off. Animations never advance turns.

To add a language, copy `en.json` to a file with a valid language tag such as `es.json` in the same folder. Set `language.name` to the native name and `language.direction` to `ltr` or `rtl`. Translate every value, including the plural forms. Keep all placeholders unchanged. Run `npm run locales` and rebuild. The menu and localized installation manifests are generated automatically. The validator checks JSON, empty strings, missing and extra keys, placeholders, simple untranslated phrases, JSX copy and static lookup keys. Review warnings and test the translation on a narrow screen.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the Vite URL under `/MyGameRoom/`. Use HTTPS or localhost for Web Crypto, clipboard access and service workers. For testing phones, use the HTTPS Pages site. The development server does not register the service worker.

| Command | Purpose |
| --- | --- |
| `npm run locales` | Check every catalog against English and scan user-facing JSX |
| `npm run lint` | Check the TypeScript source with ESLint |
| `npm run typecheck` | Check TypeScript without emitting code |
| `npm test` | Run Vitest game, AI, storage, invitation and protocol tests |
| `npm run build` | Build all six games and the versioned offline cache in `dist/` |
| `npm run preview` | Serve the production build locally |
| `node scripts/art.mjs` | Recreate the pixel landscapes and app icons |

### Browser tests

```sh
npm run build
npx playwright install chromium webkit
npm run test:e2e
npm run test:e2e -- --browser=webkit
```

Playwright starts the preview server on port 4173 or reuses one. The default tests disconnect the browser after installation, exercise the picker, keypad, fleet placement, AI, settings, saved state, local handovers, token drops, move review, word normalization, animated life stages, club kits, shootouts, timers and RTL coordinates. The public PeerJS tests are opt-in. They use isolated Chromium contexts to test invitations, room occupancy, recovery, match verification and rematches. Run them sequentially since the invitation tests share the system clipboard.

```powershell
$env:LIVE_PEER='1'
npm run test:e2e -- --workers=1
```

On macOS or Linux use `LIVE_PEER=1 npm run test:e2e -- --workers=1`. Set `E2E_URL` to a deployed URL ending with a slash to run against Pages. CI runs the deterministic game tests independently of public signaling.

For a device check, host a game on Wi-Fi and scan the invitation from a phone using cellular data. Refresh one tab after a locked guess or between fleet attacks, finish a match, and try a rematch. Test the installed games in airplane mode as well. Desktop browser automation cannot verify hardware vibration, mobile suspension or every carrier network.

## Architecture and trust

- `src/main.tsx` and `src/Hub.tsx` select a game through a query parameter. Existing Digit Duel links with only a room code still work. Fleet links add `game=fleet`, Higher or Lower links add `game=higher` and the remaining routes are `game=four`, `game=lava` and `game=penalty`. No server-side rewrites are needed.
- `src/multiplayer/transport.ts` manages PeerJS, two-seat reservations, versioned handshakes, ordered messages, heartbeats and reconnection. Separate PeerJS ID prefixes isolate the six games.
- `src/four/engine.ts` handles board rules, replay and series scoring. `session.ts` adapts the shared transport. `ai.ts` and `worker.ts` run the computer opponent. `useFour.ts` coordinates settings, timers, input, storage, effects and rooms. The board uses CSS and SVG. `src/services/audio.ts` provides a Web Audio synthesizer shared with Fleet Clash.
- `src/fleet/rules.ts` handles placement, targeting and configuration. `engine.ts` enforces energy, damage, turns and replay. `protocol.ts` handles hidden state and verification. `ai.ts`, `useFleet.ts`, `stats.ts` and the visual components separate decisions, browser state, persistence and rendering.
- Both number games use `src/game/` for scoring, AI, commitments and offline rounds. The shared number-game adapter, protocol and match state live in `src/multiplayer/`. Screens, hooks, shared types, assets, utilities and persistence have separate directories under `src/`.
- React, TypeScript, Vite and Tailwind CSS build the static app. The cover illustrations were generated for this project. Game boards and ship silhouettes use CSS and SVG. Fontsource provides local fonts. Interface icons use Lucide. Short game effects use Web Audio.

### Match verification

The room host reserves a random peer ID using the public PeerJS service. A public STUN server assists address discovery. Ordered WebRTC data channels carry gameplay directly between devices. A new visitor cannot replace the reserved second seat. Share invitations only with trusted players since direct connections can expose network addresses.

Both number games exchange salted SHA-256 commitments before play. Locks contain no digits. Both players must lock before guesses are sent. Each device scores the incoming guess locally and sends either aggregate counts or a comparison identifier. After a terminal round each device checks the revealed secret and salt and recomputes its received clues.

Fleet Clash exchanges salted SHA-256 commitments to the initial placements. The first turn comes from combining bits of both digests. A match ID, turn number, action ID and per-sender sequence identify each order and report. Defenders resolve attacks locally. Normal play transmits only orders and public reports. A mine order sends a salted SHA-256 commitment bound to the match, turn and owner. The coordinate and salt stay private until the final reveal. At battle end each device verifies the fleets and mine commitments and replays the action log to check placement legality, damage, scans, costs, limits, cooldowns, detonations, bonus turns and victory. Both must acknowledge verification before a result counts. Rematches create a new match ID and fresh commitments.

Penalty Duel exchanges club selections and host rules when both players join. Both devices derive the initial kicker from the two independent player tokens. Every penalty uses a fresh random salt and a SHA-256 commitment covering the match, penalty number, seat, role, rules, teams, prior results and direction. A client sends the direction and salt only after both commitments arrive. Each device checks the other player's reveal before scoring. A duplicate sequence has no effect, and invalid or out-of-order data halts play. Reload in the same tab to reconnect. Leaving a room explicitly ends participation.

Lava Rescue uses separate salted SHA-256 commitments for the word and for each turn's letter. The word commitment covers the match, player, agreed rules, normalized spelling and original NFC word. Only the word size, public appearance and commitment are sent at lock-in. Each turn binds its letters to the preceding shared guess history. After both locks, the devices exchange letters and their salts. Each device scores incoming guesses locally, returning only matching positions and their glyphs. The optional hint reveals two absent letters. After a terminal round both devices reveal words and salts, check the commitments, replay feedback and verify hints. Scores count after mutual acknowledgement. The same tab's session storage includes your own secret for recovery.

Four in a Row sends public moves identified by match, round, turn, seat identity, sequence and move ID. Each peer checks the pre-move position, applies gravity and calculates every winning line locally. On reconnect each browser rebuilds its board from the saved moves and compares the ordered history and score with the peer at a shared checkpoint. An invalid move or divergent history stops the game.

These are casual games. A modified browser can withhold a move, exploit local information, use a solver or abandon a match. Verification can detect inconsistent reveals and results but cannot guarantee honest play. Timers have no trusted server clock. Anyone with device access could inspect browser storage or memory.

### Recovery and network limits

The four-ability Fleet protocol uses a new move schema. Older in-progress Fleet battles cannot be resumed with this version. Both players should update before joining. Existing links, profiles, statistics and cosmetic unlocks are retained.

Each tab stores its active game and ordered outgoing messages in session storage. Heartbeats run every four seconds. On interruption the client tries to reconnect with backoff and exchanges sequence offsets to replay missing packets. Refresh the same tab to resume. Closing the tab, clearing site data, prolonged mobile suspension or losing a reserved peer ID may prevent recovery.

If joining fails, check the code, keep both apps visible, retry or create another room. A restrictive NAT, corporate firewall, VPN, carrier policy or unavailable signaling service can prevent direct connections. Try another network. No paid relay, TURN service or backend is configured.

Preferences and personal statistics remain in local storage. Completed games count for the device owner or Player 1 in local play. Invalid and unfinished matches are excluded. Clearing browser data resets this information.

## Install and deploy

Visit the hosted game picker once online to cache all six games, their scripts, fonts and artwork. On Android Chrome select Install app or Add to Home screen. On iPhone Safari choose Share and Add to Home Screen. The standalone app opens the game picker. AI, local games and solo practice work offline. Online rooms need internet access. If a previous installation still shows an older menu, close all old tabs and reopen the site after the update downloads.

In **Settings → Pages**, select **GitHub Actions**. The [workflow](.github/workflows/pages.yml) installs dependencies, checks translations, lints, checks types, runs Vitest and builds all six games on main pushes and pull requests. Successful main builds deploy with GitHub’s built-in workflow identity. No custom API secrets are needed.

Vite defaults to `/MyGameRoom/`. CI derives `PAGES_BASE` from the repository name. For root hosting set `PAGES_BASE=/` at build time. The manifest uses relative scope. The service worker caches only same-scope static resources and keeps its existing cache namespace for upgrades.
