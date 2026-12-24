# Crosstown

A modern take on *Drug Wars* (John E. Dell, 1984) for iPhone.

**Play it:** https://adeenriotshield-lgtm.github.io/crosstown/

- `web/`: the whole game. `engine.js` is the rules, `art.js` the drawings, `app.js` the screens, `stories.js` the conversations.
- `ios/Crosstown.xcodeproj`: the native iPhone app. It bundles `web/` and adds haptics, saves and the clipboard.
- `tests/`: `node tests/engine.test.js` and `node tests/ui.test.js` (needs Playwright).

## Put the native app on your iPhone

Needs a Mac with Xcode 26 or later and an iPhone on iOS 17.5 or later.

1. Open `ios/Crosstown.xcodeproj`. Keep the `web` folder beside `ios`.
2. Target Crosstown, Signing & Capabilities: pick your team and change the bundle identifier from `com.example.crosstown`.
3. Plug in the phone, choose it as the destination, press Run.

A free Apple ID works; the app then needs reinstalling every 7 days.

## Where the rules come from

- **Classic '84** follows the TI-82/83 port (gist mattmanning/1002653): price ranges, the 20-sided event roll, $5,000 debt at 10% a day, 6% bank interest, 50% hit and run chances, the 0 to 100 score. The stash and the one-loan-per-visit limit are additions.
- **Modern** follows dopewars (github.com/benmwebb/dopewars): 12 goods, price ranges, ×4 and ÷4 markets, 5% bank interest, guns, police ratings, hired help, a doctor. New here: heat, lying low, true tips, collectors, price memory, the daily run, long games.
- **Skills** (Modern and Long haul) are modelled on Stick RPG: daily energy, five trainable skills, jobs, a casino, arm wrestling, apartments and karma. Eight fictional companies trade on a daily stock market.
- The city is Los Angeles; the 1984 original was set in New York.
