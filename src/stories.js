/* Conversations. Pure data, read by engine.js.
   story: who (portrait), at (place numbers), after (a flag set earlier, plus days to wait), debt (only if you owe), pct/min (size of $n)
   node:  x text, c choices, and effects on arrival: cash (times $n), karma, hp, heat, coat, crew, xp, tip, goods, lose, debt, flag
   choice: t text, go next node, pay (times $n), need {skill: level} or {karma: n}, roll {k: skill, base, per, ok, no}
   Every node with choices keeps at least one that is always open. */
(function (root) {
  'use strict';
  const WHO = {
    dolores: { n: 'Dolores', skin: '#d9a07a', hair: '#e9e4e4', top: '#8a3ab9', style: 'bun', glasses: 1 },
    alvarez: { n: 'Officer Alvarez', skin: '#b9784f', hair: '#22386b', top: '#2f5597', style: 'cap' },
    viktor: { n: 'Viktor', skin: '#e8bd9b', hair: '#8d8480', top: '#2f8f4e', style: 'beard' },
    reggie: { n: 'Reggie', skin: '#7a4a30', hair: '#1c1718', top: '#e8a317', style: 'hat' },
    marcus: { n: 'Marcus', skin: '#8f5a3b', hair: '#141113', top: '#d62828', style: 'beanie' },
    priya: { n: 'Priya', skin: '#a96b45', hair: '#1c1420', top: '#0f8b8d', style: 'long', glasses: 1 },
    stranger: { n: 'A man in a grey suit', skin: '#e3b592', hair: '#4a4448', top: '#6b7480', style: 'short' },
    benny: { n: 'Benny', skin: '#dba27c', hair: '#3a2a20', top: '#7d4e2d', style: 'cap' },
    toni: { n: 'Toni', skin: '#c98a62', hair: '#7c2740', top: '#1f5fbf', style: 'long' },
    zelda: { n: 'Madame Zelda', skin: '#c08a66', hair: '#6a2f8f', top: '#d6457a', style: 'scarf' },
    walt: { n: 'Walt', skin: '#ecc7a8', hair: '#a9a2a0', top: '#5c677d', style: 'bald', glasses: 1 },
    sal: { n: 'Sal', skin: '#dba583', hair: '#22181a', top: '#141113', style: 'short' },
    captain: { n: 'Captain Oyelaran', skin: '#5f3a28', hair: '#f2efe8', top: '#1f3f73', style: 'cap' },
    kevin: { n: 'Kevin', skin: '#eac3a0', hair: '#a8652e', top: '#5b8f3a', style: 'short', glasses: 1 },
    pigeon: { n: 'The pigeon man', skin: '#d4a07e', hair: '#77706d', top: '#6d5a46', style: 'beard' },
    tourists: { n: 'Gunnar and Liv', skin: '#f0cfb4', hair: '#e2bf62', top: '#e8590c', style: 'long' },
    chen: { n: 'Dr. Chen', skin: '#e6bb94', hair: '#1a1719', top: '#dfe7f0', style: 'bun' },
    bride: { n: 'The bride', skin: '#cf956f', hair: '#2c1c18', top: '#f6f1ee', style: 'long' }
  };

  const STORIES = {
    dolores: { who: 'dolores', nodes: {
      start: { x: '"You. Tall one. These bags are heavier than my last husband and twice as much use."', c: [
        { t: 'Carry her bags', go: 'carry' }, { t: 'Pretend to be asleep', go: 'sleep' }] },
      sleep: { x: '"I can see your eyes moving, sweetheart." She tells the whole car about you until your stop.', karma: -4 },
      carry: { x: 'Six flights. At the top she looks at your coat, then at you. "I ran numbers for eleven years. That is a working coat. What do you sell?"', karma: 4, c: [
        { t: '"Honestly? Everything."', go: 'honest' }, { t: '"Vacuum cleaners."', go: 'vacuum' }] },
      honest: { x: '"Good. I hate liars." She makes one phone call and writes something on the back of a church bulletin.', karma: 2, tip: 1, flag: 'dolores' },
      vacuum: { x: '"In that coat." She gives you a sandwich and a long look. The sandwich is excellent.', hp: 10 }
    } },
    dolores2: { who: 'dolores', after: ['dolores', 3], debt: 1, nodes: {
      start: { x: '"There you are! Rosa has a cold and we need a fourth for cards. Sit. It is for money, we are not animals."', c: [
        { t: 'Play to win', roll: { k: 'smarts', base: 0.4, per: 0.06, ok: 'win', no: 'fleeced' } }, { t: 'Let her win', go: 'let' }, { t: '"I can\'t stay."', go: 'no' }] },
      win: { x: 'You take the pot. Silence. Then Dolores laughs until she has to sit down. "Finally, somebody who can count."', cash: 1, xp: 'smarts' },
      fleeced: { x: 'You are taken apart by three women with a combined age of 240. They thank you for coming.', cash: -0.5, xp: 'smarts' },
      let: { x: '"You let me win. Nobody has let me win since 1971." She pats your cheek. "That shark you owe? I changed his diapers. I will have a word."', karma: 5, debt: -0.2 },
      no: { x: '"Nobody ever can," she says, and deals three hands.' }
    } },
    rookie: { who: 'alvarez', nodes: {
      start: { x: '"Excuse me. Hi. Could you, uh, tell me what is in the coat?" It is his first week. The badge is on upside down.', c: [
        { t: '"Your badge is upside down."', roll: { k: 'charm', base: 0.5, per: 0.05, ok: 'badge', no: 'search' } },
        { t: 'Run', roll: { k: 'agi', base: 0.5, per: 0.05, ok: 'ran', no: 'search' } },
        { t: 'Tell him the truth', go: 'truth' }] },
      badge: { x: 'He looks down. By the time he has fixed it and looked up, you are a rumor.', xp: 'charm' },
      ran: { x: 'He chases you for one block, gets a stitch, and waves you on like a relay runner.', heat: 8, xp: 'agi' },
      search: { x: '"I am really sorry about this," he says, and means it, and takes a third of what you are carrying.', lose: 0.34, heat: 6 },
      truth: { x: 'You tell him. All of it. He is quiet for a while. "Nobody has ever just answered." He walks away, thinking hard.', karma: 5, flag: 'rookie' }
    } },
    rookie2: { who: 'alvarez', after: ['rookie', 3], nodes: {
      start: { x: 'Same cop, badge the right way up. "I should not be here. They have a list. You are on it." He holds a coffee in each hand.', c: [
        { t: 'Take the coffee and talk', go: 'coffee' }, { t: 'Give him another name', go: 'name' }, { t: 'Offer him $n', pay: 1, go: 'bribe' }] },
      coffee: { x: 'He wants to quit and open a bakery. You tell him to do it. He tears a page out of his notebook and eats it.', heat: -35, karma: 4 },
      name: { x: 'He writes it down slowly. "And he did what?" You had not thought that far. Neither of you enjoys the rest.', heat: -60, karma: -15 },
      bribe: { x: 'He looks at the money as if it were a dead bird. Then he takes it. Something in his face closes.', heat: -45, karma: -8 }
    } },
    chess: { who: 'viktor', at: [2], pct: 0.03, min: 200, nodes: {
      start: { x: '"Sit. Five minutes. $n. I am an old man, what are you afraid of?" The pieces are already set up. His side looks well rested.', c: [
        { t: 'Play for $n', pay: 1, go: 'mid' }, { t: '"Teach me instead."', go: 'teach' }, { t: 'Keep walking', go: 'walk' }] },
      mid: { x: 'Ten moves in, your bishop is not where you left it. He is looking very hard at a tree.', c: [
        { t: 'Beat him anyway', roll: { k: 'smarts', base: 0.3, per: 0.07, ok: 'win', no: 'lose' } },
        { t: '"The bishop, Viktor."', roll: { k: 'charm', base: 0.45, per: 0.05, ok: 'caught', no: 'lose' } },
        { t: 'Move two of his while he looks at the tree', roll: { k: 'agi', base: 0.35, per: 0.06, ok: 'cheat', no: 'lose' } }] },
      win: { x: '"Again," he says, already paying. "Again!" You leave while you are ahead.', cash: 2, xp: 'smarts' },
      caught: { x: 'A long silence. "Forty years," he says, "and you are the third to notice." He pays double and shakes your hand.', cash: 3 },
      cheat: { x: 'He studies the board for a full minute. "I do not remember being this bad," he says, and pays.', cash: 2, karma: -3 },
      lose: { x: 'Mate in four. He explains each move, which is worse.', xp: 'smarts' },
      teach: { x: 'He is so surprised that he does. An hour goes by. You understand knights now, and possibly your father.', xp: 'smarts', karma: 2 },
      walk: { x: '"Everyone is so busy," he tells the pigeons.' }
    } },
    sax: { who: 'reggie', pct: 0.04, min: 250, nodes: {
      start: { x: '"I will be straight with you. My horn is in the pawn shop. $n gets it out. I have an audition Friday and, right now, a kazoo."', c: [
        { t: 'Give him $n', pay: 1, go: 'gave' }, { t: '"Play me something on the kazoo."', go: 'kazoo' },
        { t: 'Buy the pawn ticket off him cheap', go: 'ticket' }, { t: 'Wish him luck', go: 'luck' }] },
      kazoo: { x: 'He plays "Round Midnight" on a kazoo. A man across the platform starts crying. You are not completely fine either.', c: [
        { t: 'Give him $n', pay: 1, go: 'gave' }, { t: 'Clap, and go', go: 'luck' }] },
      gave: { x: 'He holds the money with both hands. "I will find you," he says, and for once it is not a threat.', karma: 12, flag: 'sax' },
      ticket: { x: 'He is broke enough to take it. You sell the horn across town before lunch. It had his name inside the case.', cash: 1.5, karma: -15 },
      luck: { x: '"Luck," he says, trying it out. "Sure."' }
    } },
    sax2: { who: 'reggie', after: ['sax', 4], pct: 0.04, min: 250, nodes: {
      start: { x: 'New hat, same grin. "I got it! House band, five nights a week. I told you I would find you." He has an envelope with $n in it, several times over.', c: [
        { t: 'Take what he owes', go: 'take' }, { t: '"Keep it. Play something."', go: 'keep' }, { t: '"Know anyone who needs work?"', go: 'crew' }] },
      take: { x: '"With interest," he says, and counts it twice so you can see it is all there.', cash: 4 },
      keep: { x: 'He plays for ten minutes on a Metro platform. Three trains come and nobody gets on.', karma: 15, hp: 25 },
      crew: { x: '"My cousin. Very quiet, very large." The cousin nods. You have a runner.', crew: 1 }
    } },
    corner: { who: 'marcus', nodes: {
      start: { x: '"You know whose corner this is?" He has two friends. The friends have friends.', c: [
        { t: '"Mine, by tonight."', roll: { k: 'str', base: 0.3, per: 0.07, ok: 'beat', no: 'beaten' } },
        { t: '"What if we both got rich?"', roll: { k: 'charm', base: 0.35, per: 0.06, ok: 'deal', no: 'laugh' } },
        { t: 'Pay $n and cross the street', pay: 1, go: 'paid' }, { t: 'Leave quickly', go: 'left' }] },
      beat: { x: 'It takes about forty seconds. Marcus sits on the curb holding his jaw, and slides you a bag with his foot.', goods: 12, karma: -6, xp: 'str' },
      beaten: { x: 'It takes about forty seconds. You sit on the curb holding your jaw. They are oddly polite about it.', hp: -30, xp: 'str' },
      deal: { x: 'He thinks about it. "One of mine goes with you. To watch." The one who goes with you turns out to be very good at carrying things.', crew: 1, xp: 'charm' },
      laugh: { x: 'They laugh so hard one of them has to hold a lamp post. On the way out somebody lifts some of your stock.', lose: 0.2 },
      paid: { x: '"Pleasure," says Marcus, and holds an imaginary door for you.' },
      left: { x: 'You remember an appointment. "Tell them hi," he calls after you.' }
    } },
    reporter: { who: 'priya', pct: 0.03, min: 400, nodes: {
      start: { x: '"I am writing about the street economy. No names. I pay $n for an hour, and I already know you are not a vacuum salesman."', c: [
        { t: 'Tell her how it really works', go: 'real' }, { t: 'Make up something magnificent', roll: { k: 'charm', base: 0.4, per: 0.06, ok: 'legend', no: 'caught' } }, { t: '"What have you heard?"', roll: { k: 'smarts', base: 0.4, per: 0.06, ok: 'trade', no: 'dodge' } }, { t: 'Decline', go: 'no' }] },
      real: { x: 'She stops writing halfway through. "You know this ends badly, right?" The story runs on Sunday. It is good. It is a little too good.', cash: 1, karma: 4, heat: 18 },
      legend: { x: 'You describe a one-eyed kingpin named The Baker. The police spend a week looking for him.', cash: 1, heat: -25 },
      caught: { x: '"The Baker," she repeats. "With one eye." She closes the notebook and keeps the money.', karma: -2 },
      trade: { x: 'You ask better questions than she does. You leave knowing what the police captain had for lunch, and what the docks have coming in.', tip: 2, xp: 'smarts' },
      dodge: { x: '"That is not how interviews work," she says, not unkindly.' },
      no: { x: 'She gives you a card. It says "in case you change your mind", which you suspect she had printed.' }
    } },
    parcel: { who: 'stranger', pct: 0.05, min: 400, nodes: {
      start: { x: '"Hold this for two stops. Do not open it. A woman in a green hat will give you $n." He gets off before you can answer. The parcel is warm.', c: [
        { t: 'Hold it and wait', go: 'wait' }, { t: 'Open it', roll: { base: 0.5, per: 0, ok: 'goods', no: 'cake' } }, { t: 'Leave it on the seat', go: 'leave' }] },
      wait: { x: 'Two stops. A woman in a green hat. She smells the parcel, closes her eyes, and pays. "He remembered," she says.', cash: 1, karma: 3 },
      goods: { x: 'It is stock. Good stock. At the next stop you see a green hat on the platform, and you see it see you. You keep moving.', goods: 15, karma: -8, heat: 8 },
      cake: { x: 'It is a birthday cake. It says WELCOME HOME, MA. You try to close it again. You cannot close it again.', karma: -8 },
      leave: { x: 'Behind you, somebody else picks it up. You will wonder about this at strange times.' }
    } },
    dice: { who: 'benny', at: [1, 5, 0], pct: 0.05, min: 300, nodes: {
      start: { x: '"Back room, six chairs, one of them empty." Benny says it like a weather report. It is $n to sit down.', c: [
        { t: 'Sit and play it straight', pay: 1, roll: { k: 'smarts', base: 0.35, per: 0.06, ok: 'win', no: 'lose' } },
        { t: 'Sit and palm a card', pay: 1, roll: { k: 'agi', base: 0.4, per: 0.06, ok: 'palm', no: 'seen' } },
        { t: 'Not tonight', go: 'no' }] },
      win: { x: 'You fold when you should and bet when you should. It is the dullest triumph of your life.', cash: 2.5, xp: 'smarts' },
      lose: { x: 'Two pair. Beaten by the man who has been asking everybody what a flush is.' },
      palm: { x: 'Nobody sees. Benny, who sees everything, walks you to the door. "Do not come back," he says, warmly.', cash: 4, karma: -6 },
      seen: { x: 'The card falls out of your sleeve and lands face up. Everybody looks at it. It was not even a good card.', hp: -25, karma: -4 },
      no: { x: '"Smart," says Benny, disappointed.' }
    } },
    ex: { who: 'toni', nodes: {
      start: { x: '"Oh, you have got to be kidding me." Toni. Same laugh, not laughing. "Two years. You went out for milk."', c: [
        { t: '"I am sorry. You deserved better."', go: 'sorry' }, { t: '"The line was very long."', roll: { k: 'charm', base: 0.3, per: 0.07, ok: 'joke', no: 'slap' } }, { t: '"You must be thinking of my twin."', go: 'twin' }] },
      sorry: { x: 'She looks for the trick and cannot find one. "Huh," she says. She still has your old lining, the one with all the extra pockets. "Take it. It is haunting my closet."', karma: 8, coat: 8 },
      joke: { x: 'It gets her. She is furious that it gets her. You have coffee, and she tells you what her brother at the docks has been saying.', tip: 1, xp: 'charm' },
      slap: { x: 'You had that one coming for two years. The whole car agrees, out loud.', hp: -8 },
      twin: { x: '"Your twin has your scar," she says. The doors close between you, which is the kindest thing that could happen.', karma: -3 }
    } },
    zelda: { who: 'zelda', at: [4], pct: 0.01, min: 100, nodes: {
      start: { x: '"Zelda sees all. Zelda sees that you have $n." There is a crystal ball, and behind it, a police radio.', c: [
        { t: 'Pay for a reading', pay: 1, go: 'read' }, { t: '"Is that a police radio?"', roll: { k: 'smarts', base: 0.5, per: 0.05, ok: 'radio', no: 'curse' } }, { t: '"Tell me something real."', go: 'real' }, { t: 'Leave', go: 'no' }] },
      read: { x: 'She closes her eyes and mutters a borough, a day and a price. It is very specific for the spirit world.', tip: 1 },
      radio: { x: 'A pause. The accent goes. "Fine. Look, hon, they are nowhere near you today. Take the long way home and you will be clear by Thursday."', heat: -20 },
      curse: { x: '"Zelda curses your shoes," she says. On the way out you step in something.', karma: -1 },
      real: { x: 'She puts the ball away. "You count your money at night to get to sleep. It has stopped working." She does not charge you.', karma: 4, xp: 'charm' },
      no: { x: '"Zelda knew you would."' }
    } },
    accountant: { who: 'walt', debt: 1, pct: 0.03, min: 500, nodes: {
      start: { x: '"I keep the books for a man you owe money to." He is sweating through a good shirt. "For $n, I could misplace part of a number."', c: [
        { t: 'Pay him', pay: 1, roll: { k: 'smarts', base: 0.55, per: 0.04, ok: 'cut', no: 'sting' } }, { t: 'Tell the shark', go: 'tell' }, { t: '"Why are you doing this, Walt?"', go: 'why' }, { t: '"Never met you."', go: 'no' }] },
      cut: { x: 'You check his arithmetic, and it is beautiful. A third of what you owe stops ever having existed.', debt: -0.33 },
      sting: { x: 'Walt has a boss, and the boss has a sense of humor. Your number goes up instead.', debt: 0.1 },
      tell: { x: 'The shark thanks you and takes something off your debt. You do not see Walt on the train again.', debt: -0.25, karma: -20 },
      why: { x: '"My daughter plays the cello," he says. "Somewhere else, far away. I need the fare."', c: [
        { t: 'Give him $n and ask for nothing', pay: 1, go: 'fare' }, { t: 'Wish him well', go: 'no' }] },
      fare: { x: 'Two days later a postcard comes with no name on it, only a cello. Your debt has a coffee ring on it, and is somewhat smaller.', karma: 15, debt: -0.2 },
      no: { x: 'He nods and gets off one stop early, looking over his shoulder.' }
    } },
    fixer: { who: 'sal', at: [5], pct: 0.05, min: 500, nodes: {
      start: { x: '"My guy got stuck in an elevator. You look like you can take a punch. Three rounds, in a basement, cash. Interested?"', c: [
        { t: 'Fight to win', roll: { k: 'str', base: 0.3, per: 0.07, ok: 'win', no: 'lose' } },
        { t: '"How much to fall down?"', go: 'dive' }, { t: 'Outlast him', need: { tough: 3 }, go: 'last' }, { t: 'No thanks', go: 'no' }] },
      win: { x: 'He is bigger than you, and slower, and then he is horizontal. Sal looks at you the way other people look at sunsets.', cash: 2, hp: -10, xp: 'str' },
      lose: { x: 'You are winning until you are looking at the ceiling. It is a nice ceiling. Pressed tin.', hp: -35, cash: 0.3, xp: 'tough' },
      dive: { x: 'Second round, left hook, down you go. You sell it. An old man in the front row tears up his ticket and does not get up for a while.', cash: 1.5, karma: -10, hp: -8 },
      last: { x: 'You do not hit him once. In the third round he sits down by himself and asks if you are all right.', cash: 1.5, karma: 5, xp: 'tough' },
      no: { x: '"Smart. Ugly, but smart," says Sal, who is one of those.' }
    } },
    ferry: { who: 'captain', at: [7], pct: 0.04, min: 400, nodes: {
      start: { x: '"I am one hand short and I have forty crates. They are not on any list, so do not ask me for one." The Catalina boat leans, politely.', c: [
        { t: 'Load the crates', go: 'load' }, { t: '"What is in them?"', go: 'ask' }, { t: 'Watch the water', go: 'water' }] },
      load: { x: 'Forty crates. You feel every one. She pays in cash, and calls you "sailor" as if it had been decided.', cash: 1, xp: 'str', hp: -5 },
      ask: { x: 'She thinks about it, then opens one. Library books. "The city was going to pulp them. My sister runs a school." She waits to see what you will do.', c: [
        { t: 'Load them for free', go: 'free' }, { t: 'Ask for double', go: 'double' }] },
      free: { x: 'You load all forty, and she lets you steer for a minute and a half. You are smiling. You hope nobody saw.', karma: 14, hp: 10 },
      double: { x: 'She pays it. She does not call you "sailor".', cash: 2, karma: -9 },
      water: { x: 'Gulls, diesel, the skyline getting smaller. For once nobody wants anything from you.', hp: 12, heat: -5 }
    } },
    startup: { who: 'kevin', pct: 0.05, min: 500, nodes: {
      start: { x: '"Okay, so, picture a bicycle, but for soup." Kevin was in your dormitory. He has a binder. "I just need $n."', c: [
        { t: 'Invest $n', pay: 1, go: 'in' }, { t: 'Read the binder first', need: { smarts: 3 }, go: 'binder' }, { t: '"Kevin. No."', go: 'no' }] },
      binder: { x: 'The soup part is nonsense. The part about delivery routes is genuinely clever. He has buried it on page forty.', c: [
        { t: 'Invest, and tell him to drop the soup', pay: 1, go: 'smart' }, { t: 'Tell him about page forty, for free', go: 'free' }] },
      in: { x: '"You will not regret this!" he shouts, dropping the binder on the tracks.', flag: 'soup' },
      smart: { x: 'He stares at page forty as if somebody else had written it. "Just the bikes," he says slowly.', flag: 'bikes' },
      free: { x: 'He hugs you before you can stop him. People are looking.', karma: 8, xp: 'smarts' },
      no: { x: '"That is what the bank said," says Kevin. "And the other bank."' }
    } },
    soup: { who: 'kevin', after: ['soup', 4], pct: 0.05, min: 500, nodes: {
      start: { x: 'Kevin has a burn on one hand and is somehow happier than you have ever seen him. "So! There is news."', c: [
        { t: '"Good news?"', roll: { base: 0.3, per: 0, ok: 'boom', no: 'bust' } }, { t: '"Just give me what is left."', go: 'left' }] },
      boom: { x: '"A soup company bought it so that nobody would ever do it again!" He hands you a check. It is a real check.', cash: 5 },
      bust: { x: '"It turns out soup has momentum." He gives you a branded ladle. You own a ladle.', karma: 2 },
      left: { x: 'He empties his pockets into your hand without complaining. There is a button in there.', cash: 0.5, karma: -4 }
    } },
    bikes: { who: 'kevin', after: ['bikes', 4], pct: 0.05, min: 500, nodes: {
      start: { x: 'Kevin has a jacket with a logo on it. "Sixty riders! They go everywhere! Nobody ever looks at them!" He hears himself. "Oh. Oh no."', c: [
        { t: 'Take your share of the profit', go: 'share' }, { t: '"I could use a few of those riders."', go: 'riders' }] },
      share: { x: 'He has your cut in a folder, with a chart. You feel something unfamiliar. It may be pride.', cash: 4, karma: 3 },
      riders: { x: 'He looks at his shoes for a while. "Two," he says. "And I do not want to know."', crew: 2, karma: -6 }
    } },
    pigeon: { who: 'pigeon', at: [2, 3, 4], nodes: {
      start: { x: 'He is entirely covered in pigeons, and seems to be expecting you. "They have been talking about you," he says.', c: [
        { t: '"What are they saying?"', go: 'say' }, { t: 'Hold out your arms', go: 'arms' }, { t: 'Back away slowly', go: 'away' }] },
      say: { x: '"That one says you are kinder than you pretend. That one says you are worse." He listens. "That one just wants the sandwich."', c: [
        { t: 'Give up the sandwich', go: 'sandwich' }, { t: '"Which one is right?"', go: 'right' }] },
      sandwich: { x: 'A pigeon drops something shiny in your hand. Then another does. You decide never to tell anyone about this.', cash: 0.5, karma: 5 },
      right: { x: '"Ha," says the pigeon man. "It is only Tuesday."', xp: 'smarts' },
      arms: { x: 'Eleven pigeons. You stand there for quite a long time. Two policemen walk past, and very clearly decide not to.', heat: -15, hp: 5 },
      away: { x: 'One of them follows you for six blocks. On foot.' }
    } },
    tourists: { who: 'tourists', at: [1, 2, 3, 4], pct: 0.03, min: 300, nodes: {
      start: { x: '"Hello! We look for the famous sign on the hill. Also we would like to know, is it for sale? This is a joke that we have read about."', c: [
        { t: 'Show them the way', go: 'way' }, { t: '"Funny you should ask."', roll: { k: 'charm', base: 0.25, per: 0.07, ok: 'sold', no: 'joke' } }, { t: 'Offer to take their photo', go: 'photo' }] },
      way: { x: 'You take them up the good trail, at sunset. They cannot get over it. After a minute, looking at it with them, neither can you.', karma: 7 },
      sold: { x: 'You sell them the second L. You draw the deed on a napkin, and they pay like it is one.', cash: 2, karma: -7, xp: 'charm' },
      joke: { x: 'They laugh for a very long time, tell you it is just like in the book, and leave without paying you anything.' },
      photo: { x: 'It is a very good camera.', c: [{ t: 'Take the photo and hand it back', go: 'back' }, { t: 'Take the camera', roll: { k: 'agi', base: 0.55, per: 0.05, ok: 'stole', no: 'trip' } }] },
      back: { x: 'They insist you are in the next one. Somewhere in Norway, you are on a mantelpiece.', karma: 6 },
      stole: { x: 'You are gone before the smile leaves their faces. That is the part you will remember.', cash: 1.5, karma: -14, heat: 6 },
      trip: { x: 'You get four steps. Gunnar, it turns out, plays handball for the national team.', hp: -15, karma: -10 }
    } },
    chen: { who: 'chen', at: [3, 6], pct: 0.03, min: 400, nodes: {
      start: { x: '"You know every shortcut in this city, do not pretend you do not." She is holding a small cooler. "Fourteen minutes. It is for a nine-year-old."', c: [
        { t: 'Run', roll: { k: 'agi', base: 0.5, per: 0.05, ok: 'made', no: 'late' } }, { t: '"What does it pay?"', go: 'pay' }, { t: '"Call an ambulance."', go: 'no' }] },
      made: { x: 'Eleven minutes. You do not remember the stairs. A nurse takes the cooler and does not say thank you, because she is already running.', karma: 18, xp: 'agi' },
      late: { x: 'Seventeen minutes, but they had stretched it. "She will be fine," says Dr. Chen, much later. "Sit down before you fall down."', karma: 10, xp: 'agi' },
      pay: { x: 'She looks at you for one second longer than is comfortable. "$n," she says. You run it, and you are paid, and she never asks you again.', cash: 1, karma: -3, xp: 'agi' },
      no: { x: '"I did," she says. She is already asking somebody else.', karma: -6 }
    } },
    wedding: { who: 'bride', at: [5, 6, 1, 7], nodes: {
      start: { x: 'You ducked into a hall to get out of the heat. There is a band. The bride grabs your arm. "You are Denny\'s side, right? You are doing the toast."', c: [
        { t: 'Give the toast', roll: { k: 'charm', base: 0.4, per: 0.06, ok: 'toast', no: 'wrong' } }, { t: '"I have never met Denny."', go: 'honest' }, { t: 'Work the coat check', go: 'coats' }] },
      toast: { x: 'You talk about love for three minutes, and find you have opinions. An uncle weeps. An uncle always weeps. Six people slip you an envelope.', cash: 1, hp: 15, xp: 'charm' },
      wrong: { x: 'You call him Danny. Then David. Somebody turns off the microphone. Somebody else turns off the lights.', hp: -5, karma: -1 },
      honest: { x: '"Neither have half these people," she says, and puts a plate in your hand. You dance with someone\'s grandmother until midnight.', hp: 25, karma: 3 },
      coats: { x: 'Two hundred coats, four hundred pockets, and a band loud enough to cover it.', cash: 2, karma: -14 }
    } }
  };
  root.Stories = { WHO, STORIES };
  if (typeof module !== 'undefined') module.exports = root.Stories;
})(typeof window !== 'undefined' ? window : globalThis);
