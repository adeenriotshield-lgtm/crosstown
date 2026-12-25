# Crosstown for Unreal Engine 5.8

The whole of Crosstown on foot and by car, in eight Los Angeles neighborhoods, for PC.

## Get it running

1. Install Unreal Engine **5.8** (Epic Games Launcher) and **Visual Studio 2026** with *Game development with C++*, plus these from its *Individual components* tab: *MSVC Build Tools v14.50 for x64/x86* (Unreal 5.8 does not build with 14.51), *Windows 11 SDK (10.0.26100)* and *.NET Framework 4.8 SDK*.
2. Download this branch (green **Code** button, **Download ZIP**) and unzip it somewhere with a short path, such as `C:\Crosstown`.
3. Open the `unreal` folder and double-click **Setup.bat**. It builds the code, copies in Unreal's mannequins and imports the city.
4. Double-click **Play.bat**.

Setup looks for Unreal in `D:\UNreal` first, then where the launcher put it. To update, download the ZIP again and run Setup.bat again. Your save is kept in `Saved\SaveGames`; copy that folder across to keep playing the same run.

When only the code has changed, **Rebuild.bat** builds it and starts the game, with no import. Graphics, resolution and controls are under Esc, Settings.

If Setup stops, it names the file to send: `Saved\build.txt` or `Saved\setup.txt`.

## Controls

| | Keyboard and mouse | Gamepad |
|---|---|---|
| Move, look | WASD, mouse | Sticks |
| Sprint, jump, crouch | Shift, Space, C | A, X, left stick click |
| Get in or out of a car | F | Y |
| Drive | WASD, Space for the handbrake | Triggers, right bumper |
| Use a dealer, the Metro, a shop; talk to somebody | E | D-pad right |
| Phone | T | D-pad up |
| Zoom the camera in and out | Mouse wheel | |
| Draw the gun, aim, attack | 1, right mouse, left mouse | Left bumper, triggers |
| Pause: settings, stocks, yourself, prices | Esc, P or Tab | Start |
| In menus | W S move, A D or digits change an amount, Q all or half, Enter choose, Esc or Backspace back | D-pad, A, B, X for all |

## What is in it

- Every rule of the web game: 12 goods, skills, karma, crews, stocks, the lab, stash, bags, guns, homes, jobs, casino, police fights, events and 23 conversations. Modern, Long haul, Classic '84 and the daily run, with high scores.
- Eight places to walk and drive in. Boyle Heights, Hollywood under its sign, Griffith Park and the observatory, Downtown, Santa Monica with the pier and its wheel, Venice beach, Westwood and its campus, and the Long Beach docks. The Metro moves you between them and costs a day. So does the freeway: drive under the green sign at the end of any road, pick a place, and your car comes along.
- Shops you can walk into, with keepers behind the counter. Each neighborhood has a smoke shop with its goods and today's prices on show.
- A phone. Dealers text you news and prices, tell you where they are, and will walk over to trade.
- Real-looking people, cars and street furniture, all from free models. `Art/CREDITS.md` lists them.
- Optional, for much better cars: get Epic's free City Sample Vehicles on Fab, add it to this project, and the game uses its cars for traffic, parking and the police. It is not in this repository because Epic does not allow that. Without it every car is the hatchback.
- Third-person movement, cars you can take, traffic, pedestrians, police and five wanted stars. Strength makes you hit harder, agility makes you run faster, a better gun does more damage, and hurting people costs karma.
- Sound for the streets, the sea, engines, sirens, guns, footsteps and menus.
- Day and night, one game day every 24 minutes.

Not in it yet: music, voices and gun poses. People walk with the animations of Unreal's mannequin.

## How it is made

- `ArtTools/`: Python that makes every texture, model and the city layout. `textures.py`, `scans.py` (real scanned surfaces from Poly Haven, CC0), `preview.py rooms`, `sounds.py`, `surfaces.py` (pavement, skies, far hills and city), `rocketbox.py` (people), `blendcars.py`, `hdprops.py`, `plants.py` and `export.py`, run in that order, write `Art/` and `Content/Data/`. `preview.py` renders a picture with Blender. `check.py` tests that every place can be reached and every lane has road under it.
- `Source/Crosstown/Core/`: rules and traffic logic with no Unreal code. `Tests/run.sh` checks it against the original game, move by move.
- `Tests/syntax/run.sh` checks the grammar of the Unreal code, and `Tests/robot/run.sh` plays whole games through the real menus with random keys and mouse clicks. Both use small stand-ins for Unreal, so neither replaces a real build.
- `Source/Crosstown/`: the game. `CtCity` builds a neighborhood, `CtGameMode` runs traffic, people, police and the save, `CtMenus` has every screen.
- `Content/Python/setup_crosstown.py`: brings the art into Unreal.
