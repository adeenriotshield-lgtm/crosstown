/* The App Store edition: a street reseller of everyday merchandise. Same numbers, same rules. */
(function (root) {
  'use strict';
  const P = {
    key: 'crosstown.store.v1',
    modern: {
      watches: { name: 'Luxury watches', lo: 15000, hi: 29000, up: 1 },
      bags: { name: 'Designer bags', lo: 5500, hi: 13000, up: 1 },
      laptops: { name: 'Laptops', lo: 1500, hi: 4400 },
      phones: { name: 'Phones', lo: 1000, hi: 4400, down: 'The new phone came out this morning. Last year\'s phones are going cheap.' },
      consoles: { name: 'Game consoles', lo: 1000, hi: 2500 },
      jackets: { name: 'Leather jackets', lo: 630, hi: 1300 },
      cameras: { name: 'Cameras', lo: 540, hi: 1250, up: 1 },
      sneakers: { name: 'Sneakers', lo: 480, hi: 1280, down: 'A container of sneakers was sold off at the port. Everybody has a pair.' },
      headphones: { name: 'Headphones', lo: 315, hi: 890, down: 'An electronics chain is closing down. Headphones have bottomed out.' },
      perfume: { name: 'Perfume', lo: 220, hi: 700 },
      shades: { name: 'Sunglasses', lo: 90, hi: 250, up: 1 },
      tees: { name: 'T-shirts', lo: 11, hi: 60, down: 'Somebody misspelled a band on ten thousand T-shirts. They are dirt cheap.' }
    },
    classic: {
      watches: { name: 'Luxury watches', lo: 16000, hi: 28000, step: 1 },
      bags: { name: 'Designer bags', lo: 5000, hi: 12000, step: 1 },
      phones: { name: 'Phones', lo: 1000, hi: 4400, step: 100 },
      headphones: { name: 'Headphones', lo: 330, hi: 750, step: 10 },
      shades: { name: 'Sunglasses', lo: 70, hi: 220, step: 10 },
      tees: { name: 'T-shirts', lo: 10, hi: 50, step: 10 }
    },
    classicEvents: {
      1: ['tees', -1, 20, 20, 'Rival sellers are dumping cheap T-shirts.'],
      2: ['headphones', -1, 122, 122, 'Headphone prices have bottomed out.'],
      3: ['bags', -1, 850, 1999, 'An outlet is selling designer bags cheap.'],
      4: ['bags', 1, 18000, 42999, 'An actress wore one. Everyone is paying anything for designer bags.'],
      5: ['bags', 1, 18000, 42999, 'An actress wore one. Everyone is paying anything for designer bags.'],
      6: ['watches', 1, 80000, 139999, 'Customs seized a shipment of luxury watches. Prices are outrageous.'],
      7: ['watches', 1, 80000, 139999, 'Customs seized a shipment of luxury watches. Prices are outrageous.'],
      17: ['phones', -1, 250, 799, 'The market is flooded with refurbished phones.']
    },
    classicFinds: ['tees', 'shades', 'headphones', 'phones', 'bags'],
    up: [n => `Customs seized a shipment of ${n.toLowerCase()}. Buyers are paying four times the usual.`, n => `Every shop is sold out. ${n} are going for ridiculous money.`],
    found: (n, name) => `Somebody left a bag on the last car. It has ${n} ${name} in it, and no name.`,
    mom: { ids: ['tees', 'sneakers'], title: 'Mom did your laundry', text: (n, name) => `She found ${n} ${name} in your coat and gave them to your cousins. Your cousins look great.` },
    risk: { title: 'Free sushi', text: 'Somebody left a sealed tray of gas station sushi on the seat. It is warm. Eat it?', yes: 'Eat it', no: 'Leave it', end: 'It was Tuesday\'s sushi. It is Saturday.' },
    riskIcon: '<path d="M8 50h64l-6 16H14z" fill="#33303a"/><rect x="14" y="34" width="22" height="16" rx="6" fill="#f7f1e6"/><rect x="42" y="34" width="22" height="16" rx="6" fill="#f7f1e6"/><path d="M12 34q12-14 26 0zM40 34q12-14 26 0z" fill="#ff8a5c"/>',
    kingpin: 'Mogul',
    lab: { name: 'Workshop', make: 'Make', busy: 'Making', part: 'materials', fail: 'The press jammed and ate the whole batch. The materials are gone.', levels: ['Kitchen table', 'Back room studio', 'Warehouse studio'] },
    bases: ['Blank tee', 'Blank hoodie', 'Blank sneaker'],
    mixers: ['Fleece', 'Neon thread', 'Flame print', 'Sequins', 'Patches', 'Gold zips', 'Loud print', 'Mesh'],
    traits: ['Cozy', 'Bright', 'Hot', 'Sparkly', 'Playful', 'Golden', 'Loud', 'Breezy', 'Electric', 'Dreamy', 'Blazing', 'Frosted', 'Royal', 'Tacky'],
    shops: { 2: 'Craft fair', 3: 'Fashion district', 6: 'Fabric store' },
    gangs: 'Crews',
    howClassic: 'no skills and the old odds, including the sushi you really shouldn\'t eat.'
  };
  root.Pack = P;
  if (typeof module !== 'undefined') module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
