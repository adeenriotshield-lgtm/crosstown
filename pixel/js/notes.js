/* What changed in each update, newest first. The game is in alpha: 0.001, 0.002 and so on. 1.0 is kept for the full release.
   Add one on top with every release: the game marks it as new until the player has read it.
   add / fix: what is new and what was repaired. test: what a playtester could try. */
(function (root) {
  'use strict';
  root.Notes = [
    { v: '0.008', name: 'Patch notes', add: ['This screen. Find it on the title screen, on your phone and in the pause menu.', 'A red mark shows up when there is an update you have not read.'] },
    { v: '0.007', name: 'Medkits everywhere', add: ['Every neighborhood now sells medkits: doctors, the pub, the gym, storage, the burger stand, the dark alley and the corner shops.'], test: 'Stock up near a stronghold. Are five medkits enough for a raid?' },
    { v: '0.006', name: 'Midnight', add: ['Stay out past 12 am and a new day starts where you stand, with new prices.', 'Rent, business and gang money come in at midnight too.', 'A warning at 10 pm if you carry goods.'], fix: ['Turning off "Days get dark" no longer stops the clock.'], test: 'Carry goods past midnight. Does a day feel too short or too long?' },
    { v: '0.005', name: 'Gang wars', add: ['Gangs that hate you send goons after you. Fight them, or outrun them.', 'Three strongholds to raid, with four fighters and a boss each, in turn based fights.', 'Five tiers of weapons and armor at the gun shop. Beating bosses unlocks the better ones.', 'Beaten gangs pay you every day for two weeks. Then a tougher boss moves in.', 'A Gangs app on your phone.'], test: 'Raid The Roost in Boyle Heights. Which fights are too easy or too hard?' },
    { v: '0.004', name: 'Businesses', add: ['Open a business in a shop you own, keep it stocked or hire a manager.', 'Wash money for a gang and keep a cut, if you can handle the police getting suspicious.'], test: 'Run a front for a while. Is the money worth the risk?' },
    { v: '0.003', name: 'Home Screen app', add: ['Add the game to your Home Screen: its own icon, full screen, and it works offline.'] },
    { v: '0.002', name: 'Free roam and real estate', add: ['No last day: play as long as you like. The 30 and 60 day games are under Timed runs.', 'Homes and shops to buy, live in, rent out and fix up.'], test: 'Buy your first home. How long did it take to afford it?' },
    { v: '0.001', name: 'Pixel city', add: ['The whole game in a pixel art Los Angeles: eight neighborhoods, shops, people, cars and police.'] }
  ];
})(window);
