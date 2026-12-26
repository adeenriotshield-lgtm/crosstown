# Crosstown

A modern take on *Drug Wars* (John E. Dell, 1984) for iPhone.

Two versions of the same game, each in its own folder with its own link:

| Version | Play | Folder | What you trade |
|---|---|---|---|
| **Street edition** | [crosstown/street](https://adeenriotshield-lgtm.github.io/crosstown/street/) | [`street/`](street) | The goods from the 1984 game |
| **Store edition** (App Store) | [crosstown/store](https://adeenriotshield-lgtm.github.io/crosstown/store/) | [`store/`](store) | Watches, phones, sneakers and other everyday merchandise |

Pick one from the home page: https://adeenriotshield-lgtm.github.io/crosstown/

## Making changes

`street/` and `store/` are built, so do not edit them directly.

- `src/`: everything both versions share. `engine.js` is the rules, `art.js` the drawings, `app.js` the screens, `stories.js` the conversations.
- `editions/street.js` and `editions/store.js`: what is sold in each version, and the words that go with it.
- `node tools/build.js`: builds both folders.
- `ios/Crosstown.xcodeproj`: the native iPhone app. It bundles `store/` and adds haptics, saves and the clipboard.
- `tests/`: `node tests/engine.test.js [store]` and `node tests/ui.test.js [screenshot folder] [part] [store]` (needs Playwright). They also check that both folders are up to date and that the store edition mentions no drugs.
- `web/` only forwards old links to `street/`.

## The pixel version

`pixel/` is the same game as a walk-around pixel-art city, for PC and phone. It uses the same rules files as the street edition. It lives on the `pixel` branch and is not on the live site.

The main game there is free roam: no last day, and dying costs a hospital bill. 34 homes and shops across the city can be bought, lived in, rented out, fixed up and sold (`pixel/js/property.js`). Shops can hold a business of your own, and a gang can use it as a front (`pixel/js/business.js`). Gangs that hate you send goons, and each has a stronghold to raid in turn based fights, with five tiers of weapons and armor (`pixel/js/war.js`). Beat a boss and the stronghold is your hideout, and you can start a gang of your own: recruit, equip and pay members, bring two into fights, and leave guards for when rivals want the place back (`pixel/js/gang.js`). The same file holds the street corners, the jobs for members and the hideout upgrades. Cars, trunks, the garage, the chop shop and deliveries are in `pixel/js/cars.js`. Running all eight neighborhoods, the Old Man, the crown and its challengers are in `pixel/js/king.js`. The 30 and 60-day games are under Timed runs, with their own save.

- Play: open `pixel/play.html` in a browser. It is one file with nothing to install.
- Change: edit `pixel/js/`, `pixel/style.css` or `pixel/index.html`, then `node tools/pixel.js` to rebuild `play.html`.
- Test: `node tests/pixel.test.js [screenshot folder] [map|walk|homes|business|gangs|crew|cars|king|look|midnight|notes|roam|modern|classic|street]` (needs Playwright), and `node tests/property.test.js`, `node tests/business.test.js`, `node tests/war.test.js`, `node tests/gang.test.js` `node tests/cars.test.js` and `node tests/king.test.js` for the free roam and property rules.
- Patch notes in the game: add an entry on top of `pixel/js/notes.js` with every update.
- Phone app: `play/` is the same game with an icon, full screen and offline play, made for Add to Home Screen. `node tools/pixel.js` rebuilds it and `node tests/app.test.js` checks it.
- Pictures and music are made by code when the game loads. Fonts and licences: `pixel/CREDITS.md`.

## Put the native app on your iPhone

Needs a Mac with Xcode 26 or later and an iPhone on iOS 17.5 or later.

1. Open `ios/Crosstown.xcodeproj`. Keep the `store` folder beside `ios`.
2. Target Crosstown, Signing & Capabilities: pick your team and change the bundle identifier from `com.example.crosstown`.
3. Plug in the phone, choose it as the destination, press Run.

A free Apple ID works; the app then needs reinstalling every 7 days.

## Where the rules come from

- **Classic '84** follows the TI-82/83 port (gist mattmanning/1002653): price ranges, the 20-sided event roll, $5,000 debt at 10% a day, 6% bank interest, 50% hit and run chances, the 0 to 100 score. The stash and the one-loan-per-visit limit are additions.
- **Modern** follows dopewars (github.com/benmwebb/dopewars): 12 goods, price ranges, ×4 and ÷4 markets, 5% bank interest, guns, police ratings, hired help, a doctor. New here: heat, lying low, true tips, collectors, price memory, the daily run, long games.
- **Skills** (Modern and Long haul) are modelled on Stick RPG: daily energy, five trainable skills, jobs, a casino, arm wrestling, apartments and karma. Seven fictional companies and an index trade on a daily stock market.
- **Making things** borrows its shape from *Schedule I*: ingredients go in one at a time, some react with what is there, effects set the price and quality decides who buys. All names, recipes and numbers here are invented.
- The city is Los Angeles; the 1984 original was set in New York.
