# Crosstown for Unreal Engine 5.8

A walkable, drivable Downtown Los Angeles for PC. First version: **the code has not been compiled in Unreal yet**, so expect a fix or two on the first build.

## Get it running

1. Install Unreal Engine **5.8** (Epic Games Launcher) and **Visual Studio 2026** with *Game development with C++*.
2. Download this branch (green **Code** button, **Download ZIP**) and unzip it somewhere with a short path, such as `C:\Crosstown`.
3. Open the `unreal` folder and double-click **Setup.bat**. It builds the code, copies in Unreal's mannequins and imports the city.
4. Double-click **Play.bat**.

If Setup stops, it names the file to send: `Saved\build.txt` or `Saved\setup.txt`.

## Controls

| | Keyboard and mouse | Gamepad |
|---|---|---|
| Move, look | WASD, mouse | Sticks |
| Sprint, jump, crouch | Shift, Space, C | A, X, left stick click |
| Get in or out of a car | F | Y |
| Drive | WASD, Space for the handbrake | Triggers, right bumper |
| Use a dealer, the Metro, a shop | E | D-pad right |
| Draw the gun, aim, attack | 1, right mouse, left mouse | Left bumper, triggers |
| Pause | P or Tab | Start |

## What is in it

- 49 city blocks, 25 of them open to walk and drive, with 36 junctions and working traffic lights.
- Third-person movement, cars you can take, traffic, pedestrians, police and five wanted stars.
- The original prices, trades, loan shark and bank. The Metro moves you a day on. Stops other than Downtown are menus for now.
- Day and night, one game day every 24 minutes.

Not in it yet: sound, gun poses, skills, gangs, stocks, the lab, conversations, and the other seven stops as places.

## How it is made

- `ArtTools/`: Python that makes every texture, model and the city layout. `textures.py`, `scans.py` (real scanned surfaces from Poly Haven, CC0), `preview.py rooms` and `export.py`, run in that order, write `Art/` and `Content/Data/`. `preview.py` renders a picture with Blender.
- `Source/Crosstown/Core/`: rules and traffic logic with no Unreal code. `Tests/run.sh` checks it against the original game.
- `Source/Crosstown/`: the game. `CtCity` builds the streets at start, `CtGameMode` runs traffic, people and police.
- `Content/Python/setup_crosstown.py`: brings the art into Unreal.
