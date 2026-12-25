"""One table of materials, used by the Blender preview and by the Unreal setup script.
tex: texture set, tile: metres per repeat, tint, rough/metal (flat ones), glow: brightness, night: only glows after dark."""
T = lambda tex, tile, **k: dict(tex=tex, tile=tile, **k)
F = lambda tint, rough=.5, metal=0., **k: dict(tint=tint, rough=rough, metal=metal, **k)
MATS = {
    'Asphalt': T('Asphalt', 4, tint=(.42, .42, .44)), 'Pavement': T('Pavement', 3, tint=(.95, .97, 1.02)), 'Concrete': T('Concrete', 3.2, inst=1, wall=.9, tint=(1.35, 1.3, 1.22)), 'Brick': T('Brick', 1.5, inst=1, wall=.85, relief=.028, tint=(1.02, .78, .68)), 'Limestone': T('Limestone', 3, inst=1, wall=.8, relief=.04, tint=(1.12, 1.22, 1.42)), 'Stucco': T('Stucco', 2, inst=1, wall=.8, relief=.01, tint=(.95, .93, .9)),
    'Metal': T('Metal', 2, inst=1), 'Roof': T('Roof', 2.2, size=1, tint=(.7, .78, .88)), 'Grass': T('Grass', 2, size=1, tint=(.62, .95, .5)), 'Bark': T('Bark', 1.3, tint=(.8, .72, .62)), 'Leaf': T('Leaf', 1, leaf=1), 'DryLeaf': T('Leaf', 1, leaf=1, tint=(2.2, 1.35, .8)), 'Paint': T('Paint', 2), 'YellowPaint': T('Paint', 2, tint=(1, .62, .08)),
    'Bloom': T('Leaf', 1, leaf=1, tint=(3.4, 1.7, 21)), 'ShopLight': F((1, .95, .86), glow=9, always=1), 'ClearGlass': dict(clear=1), 'StoreSign': dict(atlas='Stores', cols=1, rows=1, lit=1, glow=2.6, flat=1), 'ExitSign': dict(atlas='Exit', cols=1, rows=1, lit=1, glow=1.6, flat=1), 'Products': dict(car=1, tex='Products', plain=1), 'JarGlass': F((.32, .36, .34), .06, .2),
    'Wood': T('Bark', 1.3, tint=(.75, .42, .24)), 'Fabric': F((1, 1, 1), .9, inst=1), 'DarkMetal': F((.035, .037, .04), .42, .7), 'Chrome': F((.75, .75, .77), .14, 1.), 'Black': F((.012, .012, .013), .55), 'Tyre': F((.018, .018, .019), .85), 'Plate': F((.85, .85, .8), .5),
    'RedPaint': F((.5, .02, .015), .38), 'BluePaint': F((.02, .08, .32), .38), 'CarPaint': F((1, 1, 1), .28, .25, inst=1, coat=1), 'CarGlass': F((.012, .016, .018), .05, 0.), 'Water': F((.02, .06, .065), .06),
    'Window': dict(atlas='Rooms', cols=4, rows=2, lit=.42, glow=5, room=(3, 4.5, 3.33, 1.15), blind=1), 'Glass': dict(atlas='Rooms', cols=4, rows=2, lit=.36, glow=4, tint=(.5, .6, .7), room=(3, 4.5, 3.33, 1.3)), 'Shop': dict(atlas='Shops', cols=4, rows=1, lit=.9, glow=7, room=(4, 6, 4.44, 1.35)), 'Lobby': dict(atlas='Shops', cols=4, rows=1, lit=1, glow=6, room=(4, 6, 4.44, 1.4)),
    'Billboard': dict(atlas='Posters', cols=2, rows=2, lit=1, glow=3, flat=1), 'Sign': F((.02, .02, .022), .45), 'MetroSign': dict(atlas='Metro', cols=1, rows=1, lit=1, glow=6, flat=1),
    'MarkerGlow': F((1, 1, 1), glow=3),
    'LampGlow': F((1, .72, .42), glow=40, night=1), 'Crown': F((1, .9, .75), glow=9, night=1), 'Beacon': F((1, .03, .02), glow=30, night=1), 'HeadLight': F((1, .95, .85), glow=25, night=1), 'TailLight': F((.5, .004, .003), .2, glow=2.2, night=1),
    'SignalGreen': F((.02, .8, .3), glow=0.), 'SignalAmber': F((.9, .38, .02), .3, glow=0.), 'SignalRed': F((.9, .02, .01), glow=14), 'SignalWalk': F((.9, .3, .05), glow=6), 'PoliceBlue': F((.02, .08, .9), .2, glow=4), 'PoliceRed': F((.9, .02, .02), .2, glow=4),
    # the other neighborhoods. size 1 takes the pattern from the ground position, size 2 from whichever way the wall faces
    'WallConcrete': T('Concrete', 3.2, size=2, inst=1, wall=.8, tint=(1.35, 1.3, 1.22)), 'WallStucco': T('Stucco', 2, size=2, inst=1, wall=.8, tint=(.95, .93, .9)), 'WallIron': T('Iron', 2, size=2, inst=1, wall=.8, tint=(1.3, 1.1, 1.05)), 'WallPlanks': T('Planks', 2.2, size=2, inst=1, wall=.8, tint=(.9, .9, .92)), 'WallBrick': T('Brick', 1.5, size=2, inst=1, wall=.8, tint=(1.02, .78, .68)), 'WallMetal': F((1, 1, 1), .5, .1, inst=1),
    'Planks': T('Planks', 2.2, tint=(.8, .8, .82)), 'Sand': T('Sand', 3, size=1, tint=(1.62, 1.5, 1.36)), 'Hill': T('Grass', 7, size=1, tint=(.82, .74, .4)), 'Sea': F((.012, .05, .062), .07, wave=1),
    'SignWhite': F((.85, .85, .83), .5), 'SkyPaint': F((.16, .42, .55), .5), 'Dome': F((.15, .24, .2), .42, .55), 'HullRed': F((.3, .035, .025), .5), 'HullBlue': F((.03, .06, .13), .45), 'BunBrown': F((.55, .27, .08), .5),
    'ShopName': dict(atlas='ShopNames', cols=4, rows=8, lit=1, glow=1.5, flat=1), 'Clay': F((.42, .15, .07), .75, inst=1),
    'NeonPink': F((1, .08, .4), glow=16, night=1), 'NeonBlue': F((.08, .35, 1), glow=16, night=1), 'ServiceSign': dict(atlas='Signs', cols=1, rows=1, lit=1, glow=2.2, flat=1),
}
