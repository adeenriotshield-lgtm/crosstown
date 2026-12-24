"""One table of materials, used by the Blender preview and by the Unreal setup script.
tex: texture set, tile: metres per repeat, tint, rough/metal (flat ones), glow: brightness, night: only glows after dark."""
T = lambda tex, tile, **k: dict(tex=tex, tile=tile, **k)
F = lambda tint, rough=.5, metal=0., **k: dict(tint=tint, rough=rough, metal=metal, **k)
MATS = {
    'Asphalt': T('Asphalt', 5), 'Pavement': T('Pavement', 3), 'Concrete': T('Concrete', 6, inst=1), 'Brick': T('Brick', 2, inst=1), 'Limestone': T('Limestone', 4.8, inst=1), 'Stucco': T('Stucco', 3, inst=1),
    'Metal': T('Metal', 2, inst=1), 'Roof': T('Roof', 3, size=1), 'Grass': T('Grass', 3, size=1), 'Bark': T('Bark', 1.5), 'Leaf': T('Leaf', 1, leaf=1), 'DryLeaf': T('Leaf', 1, leaf=1, tint=(2.2, 1.35, .8)), 'Paint': T('Paint', 2), 'YellowPaint': T('Paint', 2, tint=(1, .62, .08)),
    'Wood': T('Bark', 1.5, tint=(1.1, .7, .45)), 'Fabric': F((1, 1, 1), .9, inst=1), 'DarkMetal': F((.035, .037, .04), .42, .7), 'Chrome': F((.75, .75, .77), .14, 1.), 'Black': F((.012, .012, .013), .55), 'Tyre': F((.018, .018, .019), .85), 'Plate': F((.85, .85, .8), .5),
    'RedPaint': F((.5, .02, .015), .38), 'BluePaint': F((.02, .08, .32), .38), 'CarPaint': F((1, 1, 1), .28, .25, inst=1, coat=1), 'CarGlass': F((.012, .016, .018), .05, 0.), 'Water': F((.02, .06, .065), .06),
    'Window': dict(atlas='Rooms', cols=4, rows=2, lit=.42, glow=5), 'Glass': dict(atlas='Rooms', cols=4, rows=2, lit=.36, glow=4, tint=(.5, .6, .7)), 'Shop': dict(atlas='Shops', cols=4, rows=1, lit=.9, glow=7), 'Lobby': dict(atlas='Shops', cols=4, rows=1, lit=1, glow=6),
    'Billboard': dict(atlas='Posters', cols=2, rows=2, lit=1, glow=3, flat=1), 'Sign': F((.02, .02, .022), .45), 'MetroSign': dict(atlas='Metro', cols=1, rows=1, lit=1, glow=6, flat=1),
    'MarkerGlow': F((1, .62, .08), glow=3),
    'LampGlow': F((1, .72, .42), glow=40, night=1), 'Crown': F((1, .9, .75), glow=9, night=1), 'Beacon': F((1, .03, .02), glow=30, night=1), 'HeadLight': F((1, .95, .85), glow=25, night=1), 'TailLight': F((.55, .01, .008), .2, glow=5, night=1),
    'SignalGreen': F((.02, .8, .3), glow=0.), 'SignalAmber': F((.9, .38, .02), .3, glow=0.), 'SignalRed': F((.9, .02, .01), glow=14), 'SignalWalk': F((.9, .3, .05), glow=6), 'PoliceBlue': F((.02, .08, .9), .2, glow=4), 'PoliceRed': F((.9, .02, .02), .2, glow=4),
}
