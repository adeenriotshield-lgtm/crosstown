/* The street edition: every good, and every line of text that depends on what is being sold.
   store.js is the App Store edition of this file; tools/build.js puts each one in its own folder. */
(function (root) {
  'use strict';
  const P = {
    key: 'crosstown.v1',
    // lo/hi: normal price range. up/down: which special markets the good can have.
    modern: {
      coke: { name: 'Cocaine', lo: 15000, hi: 29000, up: 1 },
      heroin: { name: 'Heroin', lo: 5500, hi: 13000, up: 1 },
      mda: { name: 'MDA', lo: 1500, hi: 4400 },
      acid: { name: 'Acid', lo: 1000, hi: 4400, down: 'A basement lab flooded the block with cheap acid.' },
      pcp: { name: 'PCP', lo: 1000, hi: 2500 },
      shrooms: { name: 'Shrooms', lo: 630, hi: 1300 },
      opium: { name: 'Opium', lo: 540, hi: 1250, up: 1 },
      hash: { name: 'Hashish', lo: 480, hi: 1280, down: 'A freighter from Tangier just unloaded. Hashish is going for nothing.' },
      weed: { name: 'Weed', lo: 315, hi: 890, down: 'A boat slipped past the Coast Guard. Weed has bottomed out.' },
      peyote: { name: 'Peyote', lo: 220, hi: 700 },
      speed: { name: 'Speed', lo: 90, hi: 250, up: 1 },
      ludes: { name: 'Ludes', lo: 11, hi: 60, down: 'Somebody cleaned out a pharmacy. Ludes are dirt cheap.' }
    },
    classic: {
      coke: { name: 'Cocaine', lo: 16000, hi: 28000, step: 1 },
      heroin: { name: 'Heroin', lo: 5000, hi: 12000, step: 1 },
      acid: { name: 'Acid', lo: 1000, hi: 4400, step: 100 },
      weed: { name: 'Weed', lo: 330, hi: 750, step: 10 },
      speed: { name: 'Speed', lo: 70, hi: 220, step: 10 },
      ludes: { name: 'Ludes', lo: 10, hi: 50, step: 10 }
    },
    // die roll: [good, direction, lowest price, highest price, text]
    classicEvents: {
      1: ['ludes', -1, 20, 20, 'Rival dealers are dumping cheap ludes.'],
      2: ['weed', -1, 122, 122, 'Weed prices have bottomed out.'],
      3: ['heroin', -1, 850, 1999, 'Pushers are selling heroin cheap.'],
      4: ['heroin', 1, 18000, 42999, 'Addicts are paying anything for heroin.'],
      5: ['heroin', 1, 18000, 42999, 'Addicts are paying anything for heroin.'],
      6: ['coke', 1, 80000, 139999, 'Cops made a big coke bust. Prices are outrageous.'],
      7: ['coke', 1, 80000, 139999, 'Cops made a big coke bust. Prices are outrageous.'],
      17: ['acid', -1, 250, 799, 'The market is flooded with homemade acid.']
    },
    classicFinds: ['ludes', 'speed', 'weed', 'acid', 'heroin'],
    up: [n => `Big ${n.toLowerCase()} bust. Buyers are paying four times the usual.`, n => `The block is dry. ${n} is going for ridiculous money.`],
    found: (n, name) => `A dead dude on the last car was holding ${n} ${name}. Now you are.`,
    mom: { ids: ['weed', 'hash'], title: 'Mom made brownies', text: (n, name) => `She found ${n} ${name} in your coat and thought it was oregano. The brownies were great.` },
    risk: { title: 'Smells like good stuff', text: 'Somebody left weed on the seat. It smells a little like weedkiller. Smoke it?', yes: 'Smoke it', no: 'Leave it', end: 'It was weedkiller. You saw some wonderful things, briefly.' },
    riskIcon: '<path d="M40 44q-10-10 0-18t-2-20" fill="none" stroke="#b9bfb8" stroke-width="5"/><path d="M14 54l46-12 4 8-46 14z" fill="#f3ead2"/><path d="M60 42l8-2 2 8-6 2z" fill="#e8590c"/>',
    kingpin: 'Kingpin',
    // Your own product. Everything here is made up.
    lab: { name: 'Lab', make: 'Cook', busy: 'Cooking', part: 'ingredients', fail: 'The batch went up in purple smoke. The ingredients are gone.', levels: ['Hot plate', 'Back room lab', 'Warehouse lab'] },
    bases: ['Sunleaf', 'Glowcap', 'Moonrock'],
    mixers: ['Lavender', 'Cold brew', 'Hot sauce', 'Edible glitter', 'Fizz candy', 'Honey', 'Blue syrup', 'Eucalyptus'],
    traits: ['Mellow', 'Jittery', 'Spicy', 'Sparkly', 'Fizzy', 'Golden', 'Loud', 'Cool', 'Electric', 'Dreamy', 'Volcanic', 'Frosted', 'Royal', 'Cursed'],
    shops: { 2: 'Garden center', 3: 'Corner store', 6: 'Pharmacy' },
    gangs: 'Gangs',
    howClassic: 'no skills and the old odds, including the weed you really shouldn\'t smoke.'
  };
  root.Pack = P;
  if (typeof module !== 'undefined') module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
