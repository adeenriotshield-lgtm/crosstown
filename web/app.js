/* Screens and input. Everything on screen is drawn from the game state S plus the open sheet V. */
{
  const T = window.Stories, G = window.Game, A = window.Art, $ = q => document.querySelector(q);
  const app = $('#app'), dlg = $('#sheet');
  const KEY = 'crosstown.v1';
  const usd = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
  const short = n => { const a = Math.abs(n), g = n < 0 ? '-$' : '$'; const cut = (x, u) => g + (Math.floor(x * 100) / 100).toFixed(x < 100 ? 2 : 1).replace(/\.?0+$/, '') + u; return a >= 1e9 ? cut(a / 1e9, 'B') : a >= 1e7 ? cut(a / 1e6, 'M') : usd(n); };
  const SV = { shark: 'Loan shark', bank: 'Bank', stash: 'Stash', pub: 'Pub', guns: 'Gun shop', doctor: 'Doctor', gym: 'Gym', courts: 'Handball courts', track: 'Hiking trail', college: 'College', office: 'Office job', burgers: 'Burger stand', casino: 'Casino', homes: 'Apartments', kitchen: 'Soup kitchen', alley: 'Dark alley', talk: 'Talk to someone' };
  const localDay = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  /* ---------- saving: the native app hands us its copy, a browser uses localStorage ---------- */
  const native = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.native;
  const post = m => { try { if (native) native.postMessage(m); } catch (e) { /* not in the app */ } };
  const blank = () => ({ game: null, scores: [], sound: true, mode: 'modern' });
  const parse = t => { try { const o = JSON.parse(t); return o && typeof o === 'object' ? Object.assign(blank(), o) : null; } catch (e) { return null; } };
  let D = parse(window.__save), S = null, V = null, moving = false, home = true, preset = 'modern';
  if (!D) { try { D = parse(localStorage.getItem(KEY)); } catch (e) { /* storage blocked */ } }
  D = D || blank();
  function save() {
    D.game = S && !S.over ? S : null;
    const t = JSON.stringify(D);
    try { localStorage.setItem(KEY, t); } catch (e) { /* storage blocked */ }
    post({ t: 'save', data: t });
  }

  /* ---------- sound and haptics ---------- */
  let ac;
  const TUNE = { tap: [[520, .03]], buy: [[330, .05], [440, .07]], sell: [[660, .05], [880, .06], [1175, .1]], bad: [[200, .12], [140, .2]], good: [[523, .07], [784, .12]], ride: [[784, .13], [622, .22]], shot: [[90, .12]], end: [[392, .12], [523, .12], [659, .12], [784, .3]] };
  function sfx(k) {
    post({ t: 'haptic', k });
    if (!D.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      let t = ac.currentTime + .01;
      for (const [f, d] of TUNE[k] || TUNE.tap) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = k === 'shot' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(k === 'shot' ? .18 : .1, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d * .8;
      }
    } catch (e) { /* no audio here */ }
  }

  /* ---------- playing ---------- */
  function start(daily) {
    S = daily ? G.create({ pick: true, mode: 'modern', seed: G.hash(localDay(), 3), daily: localDay() }) : G.create({ pick: true, mode: preset === 'classic' ? 'classic' : 'modern', days: preset === 'long' ? 60 : 30 });
    D.mode = preset; home = false; V = null; offer(); save(); sfx('ride'); draw();
  }
  function act(a, snd) {
    if (!G.act(S, a)) return false;
    if (S.over) finish(); else if (snd) sfx(snd);
    save(); return true;
  }
  function finish() {
    const n = S.over.net;
    D.scores.push({ n, mode: S.mode, days: S.days, day: S.day, dead: S.over.dead, daily: S.daily, at: localDay(), id: S.seed });
    D.scores.sort((a, b) => b.n - a.n); D.scores = D.scores.slice(0, 50);
    sfx(S.over.dead ? 'bad' : 'end');
  }

  /* ---------- main screen ---------- */
  function draw() {
    app.innerHTML = S && S.over ? endScreen() : home || !S ? titleScreen() : gameScreen();
    sheet();
  }
  const sign = (P, right) => `<header class="sign"><span class="bul" style="background:${P.color}">${P.b}</span><h1 ${P.name.length > 12 ? 'class="long"' : ''}>${P.name}</h1>${right}</header>`;
  function gameScreen() {
    const P = G.PLACES[S.at], goods = G.goods(S), sv = G.services(S), last = S.day === S.days, modern = S.mode === 'modern';
    const tips = S.tips.filter(t => t.day === S.day && t.at !== S.at);
    const list = Object.keys(goods).filter(g => S.prices[g]), gone = Object.keys(S.inv).filter(g => !S.prices[g]);
    return sign(P, `<span class="day">${last ? 'Last day' : `Day ${S.day} of ${S.days}`}</span><button class="menu" data-a="menu" aria-label="Menu"><svg width="22" height="18" viewBox="0 0 22 18"><path d="M1 2h20M1 9h20M1 16h20" stroke="#fff" stroke-width="2.5"/></svg></button>`) +
      `<div class="scene">${A.scene(S.at, P, moving)}</div>
      <section class="stats" aria-label="Money"><div><span>Cash</span><b>${short(S.cash)}</b></div><div><span>Bank</span><b>${short(S.bank)}</b></div><div><span>Debt</span><b class="${S.debt ? 'owe' : ''}">${short(S.debt)}</b></div></section>
      <section class="meters"><div>Pockets <b>${G.used(S)}/${G.capacity(S)}</b><i style="--w:${Math.min(100, G.used(S) / Math.max(1, G.capacity(S)) * 100)}%;--c:var(--ink)"></i></div><div>Health <b>${S.hp}</b><i style="--w:${S.hp / G.maxHp(S) * 100}%;--c:#2f8f4e"></i></div>${modern ? `<div>Heat <b>${Math.round(S.heat)}</b><i style="--w:${S.heat}%;--c:var(--red)"></i></div><div>Energy <b>${S.energy}/${G.maxEnergy(S)}</b><i style="--w:${S.energy / G.maxEnergy(S) * 100}%;--c:#e8a317"></i></div>` : ''}</section>
      <main>${S.news.map(n => `<div class="news ${n.dir < 0 ? 'lo' : ''}">${n.text}</div>`).join('')}${tips.map(t => `<div class="news ${t.dir < 0 ? 'lo' : ''}">Your tip is for today: ${G.tipText(S, t).replace(/ on day.*/, '.')}</div>`).join('')}
      ${S.sk ? G.stockNews(S).filter(n => n.i === undefined ? Object.keys(S.port).length : S.port[n.i]).map(n => `<div class="news ${n.dir > 0 ? 'lo' : ''}">Stocks: ${n.text}</div>`).join('') : ''}
      ${sv.length ? `<div class="sv">${sv.map(x => `<button data-a="${x === 'talk' ? 'talk' : 'sv'}" data-k="${x}" ${x === 'talk' && (!S.energy || S.talked === S.day) ? 'disabled' : ''}>${SV[x]}</button>`).join('')}</div>` : ''}
      ${list.map(g => goodRow(g, goods[g])).join('')}
      ${gone.map(g => `<button class="good" data-a="trade" data-g="${g}"><span><b>${goods[g].name}</b><small>You hold ${S.inv[g]}</small></span><span></span><small>No buyers here</small></button>`).join('')}</main>
      <footer>${S.sk ? '<button class="btn" data-a="stocks">Stocks</button>' : ''}<button class="btn" data-a="coat">${S.sk ? 'You' : 'Your coat'}</button>${last ? '<button class="btn go" data-a="finish">Cash out</button>' : '<button class="btn go" data-a="ride">Take the Metro</button>'}</footer>`;
  }
  function goodRow(g, m) {
    const p = S.prices[g], have = S.inv[g], x = Math.max(4, Math.min(96, (p - m.lo) / (m.hi - m.lo) * 100)), hot = p > m.hi, cold = p < m.lo;
    const diff = have ? Math.round((G.sellPrice(S, g) - S.cost[g]) * have) : 0;
    return `<button class="good" data-a="trade" data-g="${g}"><span><b>${m.name}</b>${have ? `<small class="${diff >= 0 ? 'up' : 'dn'}">${have} held, ${diff ? `${diff > 0 ? 'up' : 'down'} ${short(Math.abs(diff))}` : 'even'}</small>` : `<small>${short(m.lo)} to ${short(m.hi)}</small>`}</span><span class="rng" style="--x:${x}%;--c:${hot ? 'var(--redtx)' : cold ? 'var(--good)' : 'var(--ink)'}"></span><span class="pr ${hot ? 'hot' : cold ? 'cold' : ''}">${usd(p)}</span></button>`;
  }

  /* ---------- sheets ---------- */
  const head = t => `<div class="top"><h2 id="sheet-title">${t}</h2><button class="x" data-a="close" aria-label="Close">×</button></div>`;
  const kv = (k, v, c = '') => `<div class="kv"><span>${k}</span><b class="${c}">${v}</b></div>`;
  function sheet() {
    let h = '', lock = false;
    if (S && !S.over && !home) {
      if (S.fight) { h = fightSheet(); lock = true; }
      else if (S.q.length) { h = eventSheet(S.q[0]); lock = true; }
    }
    if (!h && V) h = SHEETS[V.k]();
    if (!h) { if (dlg.open) dlg.close(); dlg.innerHTML = ''; return; }
    dlg.dataset.lock = lock ? '1' : '';
    dlg.innerHTML = `<div class="sh">${h}</div>`;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }
  function eventSheet(e) {
    if (e.k === 'story') {
      const t = T.STORIES[e.id], p = T.WHO[t.who], d = G.node(e), fill = x => x.replace(/\$n/g, usd(e.n));
      return `<div class="who2">${A.face(p)}<h2 id="sheet-title">${p.n}</h2></div>${e.said ? `<p class="said">You: ${fill(e.said)}</p>` : ''}<p class="line">${fill(d.x)}</p>${e.sum.length ? `<ul class="sum">${e.sum.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}` + (d.c ? d.c.map((c, i) => {
        const ok = G.canChoose(S, c, e.n), nd = Object.keys(c.need || {}).map(k => `Needs ${k === 'karma' ? 'karma' : G.SKILLS[k].name} ${c.need[k]}`)[0];
        const sub = nd || (c.roll ? `${Math.round(G.odds(S, c.roll) * 100)}% chance${c.roll.k ? `, ${G.SKILLS[c.roll.k].name}` : ''}` : '') || (ok ? '' : 'You can\'t afford it');
        return `<button class="opt" data-a="ans" data-i="${i}" ${ok ? '' : 'disabled'}><b>${fill(c.t)}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
      }).join('') : '<button class="btn blk" data-a="ans" data-y="">Keep moving</button>');
    }
    if (e.k === 'pick') return `<h2 id="sheet-title">${e.title}</h2><p>Pick a head start. You can train every skill later.</p>${G.START.map((c, i) => `<button class="who" data-a="ans" data-i="${i}">${A.me(c.sk)}<span><b>${c.name}</b>${c.text}</span></button>`).join('')}`;
    return `<div class="ev sh" style="padding:0">${A.icon(e.art)}<h2 id="sheet-title">${e.title}</h2><p>${e.text}</p></div>` + (e.k === 'ask'
      ? `<div class="row"><button class="btn" data-a="ans" data-y="">${e.no}</button><button class="btn blk" data-a="ans" data-y="1">${e.yes}</button></div>`
      : `<button class="btn blk" data-a="ans" data-y="">Keep moving</button>`);
  }
  function fightSheet() {
    const F = S.fight, c = G.COPS[F.lvl], armed = G.gunCount(S);
    let squad = '';
    for (let i = 0; i < F.start; i++) { if (i === Math.floor(F.start / 2)) squad += A.cop(true, F.done === 'won'); squad += A.cop(false, i >= F.deputies); }
    return `<div class="fight"><div class="siren" style="margin-top:-18px;margin-bottom:14px"></div><h2 id="sheet-title">${c.name}</h2><div class="squad">${squad}</div></div>
      <div aria-live="polite" style="font-size:18px;min-height:52px">${F.log.map(l => `<p>${l}</p>`).join('')}</div>
      <div><div class="kv" style="border:0;padding:0 0 5px"><span>Your health${S.crew ? `, ${S.crew} ${S.crew > 1 ? 'runners' : 'runner'} with you` : ''}</span><b>${S.hp} of ${G.maxHp(S)}</b></div><div class="hp"><i style="width:${S.hp / G.maxHp(S) * 100}%"></i></div></div>
      ${F.done ? `<button class="btn blk" data-a="fight" data-h="leave">Keep moving</button>` : `<div class="row"><button class="btn go" data-a="fight" data-h="run">Run</button><button class="btn blk" data-a="fight" data-h="shoot" ${armed || S.sk ? '' : 'disabled'}>${armed ? 'Shoot' : S.sk ? 'Punch' : 'No gun'}</button></div>${S.mode === 'modern' && G.carried(S) ? '<button class="btn" data-a="fight" data-h="drop">Dump everything and walk</button>' : ''}`}`;
  }

  // One number picker, used for trading, banking, debt and the stash
  const picker = (max, label) => `<div class="qty"><button data-a="step" data-d="-1" aria-label="Less">−</button><input id="amount" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="${label}" value="${V.n}"><button data-a="step" data-d="1" aria-label="More">+</button></div>
    <input type="range" id="slide" min="0" max="${max}" value="${V.n}" aria-label="${label}" ${max ? '' : 'disabled'}>
    <div class="chips">${[['25%', .25], ['Half', .5], ['Max', 1]].map(([t, f]) => `<button data-a="part" data-f="${f}">${t}</button>`).join('')}</div>`;
  function limit() {
    if (V.k === 'trade') return V.side === 'buy' ? G.maxBuy(S, V.g) : S.inv[V.g] || 0;
    if (V.k === 'bank') return V.side === 'in' ? S.cash : S.bank;
    if (V.k === 'shark') return V.side === 'repay' ? Math.min(S.cash, S.debt) : G.maxBorrow(S);
    if (V.k === 'stock') return V.side === 'sbuy' ? Math.floor(S.cash / G.stockPrice(S, V.i)) : S.port[V.i] || 0;
    if (V.k === 'casino') return S.energy ? Math.min(S.cash, G.BET) : 0;
    if (V.k === 'stash') return V.side === 'in' ? S.inv[V.g] || 0 : Math.min(S.stash[V.g] || 0, G.free(S));
    return 0;
  }
  function confirmText() {
    if (V.k === 'trade') {
      const p = V.side === 'buy' ? S.prices[V.g] : G.sellPrice(S, V.g), t = p * V.n;
      if (!p) return `Throw away ${V.n}`;
      return V.side === 'buy' ? `Buy ${V.n} for ${usd(t)}` : `Sell ${V.n} for ${usd(t)}`;
    }
    if (V.k === 'stock') return `${V.side === 'sbuy' ? 'Buy' : 'Sell'} ${V.n.toLocaleString('en-US')} for ${usd(V.n * G.stockPrice(S, V.i))}`;
    if (V.k === 'casino') return `Bet ${usd(V.n)} on ${V.side}`;
    if (V.k === 'bank') return `${V.side === 'in' ? 'Deposit' : 'Withdraw'} ${usd(V.n)}`;
    if (V.k === 'shark') return `${V.side === 'repay' ? 'Pay back' : 'Borrow'} ${usd(V.n)}`;
    return `${V.side === 'in' ? 'Leave' : 'Take'} ${V.n}`;
  }
  function hint() {
    if (V.k === 'stock') { const p = G.stockPrice(S, V.i); if (V.side === 'sbuy') return `Leaves ${usd(S.cash - p * V.n)} cash.`; const d = Math.round((p - (S.portCost[V.i] || 0)) * V.n); return `${d >= 0 ? 'Profit' : 'Loss'} ${usd(Math.abs(d))}.`; }
    if (V.k === 'trade' && S.prices[V.g]) {
      if (V.side === 'sell') { const d = Math.round((G.sellPrice(S, V.g) - (S.cost[V.g] || 0)) * V.n), c = G.sellPrice(S, V.g) - S.prices[V.g]; return `${c ? `Your charm adds ${usd(c)} each. ` : ''}${d >= 0 ? 'Profit' : 'Loss'} ${usd(Math.abs(d))}. You paid ${usd(S.cost[V.g] || 0)} each on average.`; }
      return `Leaves ${usd(S.cash - S.prices[V.g] * V.n)} cash and ${G.free(S) - V.n} pockets.`;
    }
    return '';
  }
  function setN(n, from) {
    V.n = Math.max(0, Math.min(limit(), Math.floor(n) || 0));
    const a = $('#amount'), r = $('#slide'), c = $('#confirm'), h = $('#hint');
    if (a && (from !== a || String(V.n) !== a.value) && !(from === a && a.value === '')) a.value = V.n;
    if (r && from !== r) r.value = V.n;
    if (c) { c.textContent = confirmText(); c.disabled = !V.n; }
    if (h) h.textContent = hint();
  }
  const seg = o => `<div class="seg">${o.map(([k, t]) => `<button data-a="side" data-s="${k}" aria-pressed="${V.side === k}">${t}</button>`).join('')}</div>`;
  const confirm = () => `<button class="btn go" id="confirm" data-a="confirm" ${V.n ? '' : 'disabled'}>${confirmText()}</button>`;
  const goodPick = (o) => `<div style="max-height:32vh;overflow:auto">${Object.keys(o).map(g => `<button class="kv" style="width:100%;min-height:44px;align-items:center;${V.g === g ? 'font-weight:700' : ''}" data-a="pick" data-g="${g}" aria-pressed="${V.g === g}"><span>${G.goods(S)[g].name}</span><b>${o[g]}${V.g === g ? ' selected' : ''}</b></button>`).join('')}</div>`;

  const energy = () => `<p class="dim">Energy today: ${S.energy} of ${G.maxEnergy(S)}. ${S.energy ? 'Each go uses 1.' : 'Ride or lie low to start a new day.'}</p>`;
  const note = () => `<p class="note" role="status">${V.note || ''}</p>`;
  const bar = k => { const x = S.sk[k]; return `<div class="sk"><div class="kv" style="border:0;padding:0"><b>${G.SKILLS[k].name}</b><b>${x.lv}</b></div><div class="pips">${Array.from({ length: G.MAX_SKILL }, (_, i) => `<i style="--w:${i < x.lv ? 100 : i === x.lv ? x.xp / G.need(x.lv) * 100 : 0}%"></i>`).join('')}</div><p class="dim">${G.SKILLS[k].does(x.lv)}</p></div>`; };
  const kbar = () => `<div class="sk"><div class="kv" style="border:0;padding:0"><b>Karma</b><b>${G.karmaName(S)}, ${S.karma > 0 ? '+' : ''}${S.karma}</b></div><div class="karma" style="--x:${(S.karma + 100) / 2}%"></div><p class="dim">${S.karma >= 60 ? 'Police mostly leave you alone, strangers help you, and someone will save your life once.' : S.karma >= 20 ? 'Fewer police and muggers, and friends share more.' : S.karma > -20 ? 'Kindness brings luck and quiet police. Cruelty brings fear and money.' : 'Muggers avoid you, collectors hesitate, guns cost 30% less and robberies pay more. But police come more often.'}</p></div>`;
  const DO = { gym: { str: 'Lift weights', tough: 'Spar' }, courts: { agi: 'Play handball' }, track: { tough: 'Run the hill' }, college: { smarts: 'Take a class' }, pub: { charm: 'Work the room' } };
  const train = at => Object.keys(G.TRAIN[at]).map(k => { const p = G.trainPrice(S, at, k), x = S.sk[k], max = x.lv >= G.MAX_SKILL, left = G.need(x.lv) - x.xp; return bar(k) + `<button class="btn blk" data-a="train" data-at="${at}" data-k="${k}" ${max || !S.energy || S.cash < p ? 'disabled' : ''}>${max ? 'Nothing left to learn' : `${DO[at][k]}, ${p ? usd(p) : 'free'}`}</button>${max ? '' : `<p class="dim" style="margin-top:-8px">${left} more ${left > 1 ? 'sessions' : 'session'} to level ${x.lv + 1}</p>`}`; }).join('');
  const place = (at, text) => () => head(SV[at]) + `<p>${text}</p>` + energy() + note() + train(at);

  const move = x => `<span class="${x >= 0 ? 'up' : 'dn'}">${x >= 0 ? '▲' : '▼'} ${Math.abs(x * 100).toFixed(1)}%</span>`;
  const past = (i, n) => Array.from({ length: n }, (_, k) => G.quote(S, i, S.day - n + 1 + k).p);
  const SHEETS = {
    tour() { return head('First time here?') + '<p>Five taps and you will know how everything works.</p><div class="row"><button class="btn" data-a="skip">Skip</button><button class="btn go" data-a="tour">Show me</button></div>'; },
    stocks() {
      const v = G.stockValue(S), paid = Object.keys(S.port).reduce((a, i) => a + S.port[i] * S.portCost[i], 0), news = G.stockNews(S);
      return head('Stocks') + (v ? `<p>Your shares are worth <b>${usd(v)}</b>, ${v >= paid ? 'up' : 'down'} ${usd(Math.abs(v - paid))}.</p>` : '<p>Prices change every day, the same all over town. Shares take no pockets and nobody can mug you for them.</p>') +
        (news.length ? `<div>${news.map(n => `<p class="${n.dir > 0 ? 'up' : 'dn'}">${n.text}</p>`).join('')}</div>` : '') +
        `<div class="stl">${G.STOCKS.map((k, i) => `<button class="good" data-a="stock" data-i="${i}"><span><b>${k.name}</b><small>${S.port[i] ? `${S.port[i].toLocaleString('en-US')} shares, ${short(S.port[i] * G.stockPrice(S, i))}` : k.risk}</small></span>${A.spark(past(i, 10))}<span class="pr">${usd(G.stockPrice(S, i))}<small>${move(G.stockMove(S, i))}</small></span></button>`).join('')}</div>`;
    },
    stock() {
      const k = G.STOCKS[V.i], have = S.port[V.i] || 0, n = Math.min(S.day + 9, 20), v = past(V.i, n), r = G.read(S, V.i), first = S.day - n + 1;
      return head(k.name) + `<div class="kv" style="border:0;padding:0"><b class="big" style="font-size:34px">${usd(G.stockPrice(S, V.i))}</b><span id="tip" style="text-align:right">Today<br>${move(G.stockMove(S, V.i))}</span></div>` + A.chart(v, first, S.portCost[V.i]) +
        `<p class="dim">${n} days, ${usd(Math.min(...v))} to ${usd(Math.max(...v))}. Touch the line to read a day.</p>` + note() +
        (r ? `<p>Your read: <b>${r > 0 ? 'up' : 'down'} tomorrow</b>. Right about ${Math.round(G.readOdds(S) * 100)}% of the time.</p>` : S.sk.smarts.lv ? '' : '<p class="dim">Train Smarts to get a read on tomorrow.</p>') +
        seg([['sbuy', 'Buy'], ['ssell', `Sell (${have.toLocaleString('en-US')})`]]) + picker(limit(), 'Shares') + `<p id="hint" class="dim">${hint()}</p>` + confirm() + '<button class="btn" data-a="stocks">All stocks</button>';
    },
    gym: place('gym', 'Iron, chalk and a heavy bag held together with tape.'),
    courts: place('courts', 'Old men with bad knees will run you off the wall. Free, if you can take it.'),
    track: place('track', 'Up to the observatory and back. Then again. Free.'),
    college: place('college', 'Night classes. Accounting, mostly. It turns out to be useful.'),
    kitchen() {
      const n = G.donation(S), given = S.gave === S.day;
      return head('Soup kitchen') + '<p>Long tables, bad coffee, good people.</p>' + energy() + note() + kbar() + `<button class="btn blk" data-a="deed" data-t="volunteer" ${S.energy ? '' : 'disabled'}>Serve lunch, karma +6</button><button class="btn blk" data-a="deed" data-t="donate" ${given || S.cash < n ? 'disabled' : ''}>${given ? 'You already gave today' : `Donate ${usd(n)}, karma +10`}</button>`;
    },
    alley() {
      return head('Dark alley') + `<p>People cut through here to save two minutes. You could rob one.</p>` + energy() + note() + kbar() + `<button class="btn go" data-a="deed" data-t="rob" ${S.energy && S.hp > 15 ? '' : 'disabled'}>Rob someone, karma −12</button><p class="dim">${S.hp > 15 ? `Your strength gives you a ${Math.round(G.robOdds(S) * 100)}% chance. If it goes wrong you lose 15 health. Heat goes up either way.` : 'You are too hurt to try.'}</p>`;
    },
    office() {
      const j = G.job(S), next = G.JOBS.find(x => x.need > S.sk.smarts.lv);
      return head('Office job') + `<p>You are in: <b>${j.name}</b>. ${next ? `${next.name} needs Smarts ${next.need} and pays ${usd(next.pay)}.` : 'There is nowhere higher to go.'}</p><p class="dim">Honest work also cools your heat a little.</p>` + energy() + note() + `<button class="btn blk" data-a="work" data-at="office" ${S.energy ? '' : 'disabled'}>Work a shift for ${usd(j.pay)}</button>`;
    },
    burgers() {
      return head('Burger stand') + `<p>Paper hat included. Charm earns tips. Honest work also cools your heat a little.</p>` + energy() + note() + `<button class="btn blk" data-a="work" data-at="burgers" ${S.energy ? '' : 'disabled'}>Work a shift for ${usd(150 + 50 * S.sk.charm.lv)}</button>`;
    },
    casino() {
      return head('Casino') + A.wheel(V.hit, V.spin) + `<p class="dim">Red and black pay even money. Green pays 17 to 1. Table limit ${usd(G.BET)}.</p>` + energy() + note() + seg([['red', 'Red'], ['black', 'Black'], ['green', 'Green']]) + picker(limit(), 'Bet in dollars') + confirm();
    },
    homes() {
      return head('Apartments') + `<p class="dim">A better place means more energy every day, and healing overnight. The money is spent, so buy early or not at all.</p><div>${G.HOMES.map((h, i) => `<div class="kv" style="align-items:center;min-height:62px"><span><b style="text-align:left">${h.name}</b><br><span class="dim">${h.energy} energy a day${h.heal ? `, heals ${h.heal}` : ''}</span></span>${i === S.home ? '<b>Yours</b>' : i < S.home ? '' : `<button class="btn blk" style="flex:none" data-a="do" data-t="home" data-i="${i}" ${S.cash < h.price ? 'disabled' : ''}>${usd(h.price)}</button>`}</div>`).join('')}</div>`;
    },
    trade() {
      const m = G.goods(S)[V.g], p = S.prices[V.g], here = Object.entries(S.seen).filter(([i, x]) => +i !== S.at && x.p[V.g]).sort((a, b) => b[1].day - a[1].day).slice(0, 4);
      if (!p) return head(m.name) + `<p>Nobody in ${G.PLACES[S.at].name} wants it today. You hold ${S.inv[V.g] || 0}.</p>` + picker(limit(), 'Quantity') + confirm();
      return head(`${m.name}, ${usd(p)}`) + seg([['buy', `Buy (${G.maxBuy(S, V.g)})`], ['sell', `Sell (${S.inv[V.g] || 0})`]]) + picker(limit(), 'Quantity') + `<p id="hint" class="dim">${hint()}</p>` + confirm() +
        `<div>${kv('Usual price', `${usd(m.lo)} to ${usd(m.hi)}`)}${here.map(([i, x]) => kv(`${G.PLACES[i].name}, day ${x.day}`, usd(x.p[V.g]), x.p[V.g] > p ? 'up' : 'dn')).join('')}</div>`;
    },
    ride() {
      if (V.to === null) return head('Where to?') + A.map(S, null, G) + `<p class="dim">Every ride takes a day.${S.debt ? ` Your debt grows to ${usd(Math.floor(S.debt * (1 + G.debtRate(S)) + 1e-6))} overnight.` : ''}</p><button class="btn go" disabled>Pick a stop</button>`;
      const P = G.PLACES[V.to], x = S.seen[V.to], here = V.to === S.at, sv = G.PLACES[V.to].sv.filter(k => S.sk || ['shark', 'bank', 'stash'].includes(k)), tips = S.tips.filter(t => t.at === V.to);
      const held = x && !here ? Object.keys(S.inv).filter(g => x.p[g]).slice(0, 3) : [];
      const low = S.mode === 'classic' && here;
      return head('Where to?') + A.map(S, V.to, G) +
        `<div><b style="font-size:19px">${P.name}</b><p class="dim">${here ? (low ? 'Pick another stop.' : 'Lie low for a day. Heat drops a lot, you heal a little, and the market changes.') : `${sv.length ? sv.map(k => SV[k]).join(', ') + '. ' : ''}${S.mode === 'modern' ? (P.cops >= 70 ? 'Heavy police.' : P.cops >= 40 ? 'Some police.' : 'Light police.') : ''} ${x ? `Last visit: day ${x.day}.` : 'Not visited yet.'}`}</p>
        ${held.length ? `<p class="dim">Paid then: ${held.map(g => `${G.goods(S)[g].name} ${usd(x.p[g])}`).join(', ')}.</p>` : ''}${tips.map(t => `<p class="${t.dir > 0 ? 'dn' : 'up'}">Tip: ${G.tipText(S, t)}</p>`).join('')}</div>
        <button class="btn go" data-a="go" ${low ? 'disabled' : ''}>${here ? 'Lie low here' : `Ride to ${P.name}`}</button>${S.debt ? `<p class="dim">Your debt grows to ${usd(Math.floor(S.debt * (1 + G.debtRate(S)) + 1e-6))} overnight.</p>` : ''}`;
    },
    coat() {
      const goods = G.goods(S), inv = Object.keys(S.inv), guns = Object.keys(S.guns), n = G.net(S);
      return head(S.sk ? S.who || 'You' : 'Your coat') + (S.sk ? `<div class="self">${A.me(Object.fromEntries(Object.keys(S.sk).map(k => [k, S.sk[k].lv])), S.karma)}<p>${G.HOMES[S.home].name}. ${G.job(S).name} material.<br><span class="dim">Train at the gym (Venice), courts (Boyle Heights), trail (Griffith Park), college (Westwood) and pub (Hollywood).</span></p></div>${kbar()}${Object.keys(G.SKILLS).map(bar).join('')}<h2 style="font-size:20px">In your coat</h2>` : '') + `<div>${inv.length ? inv.map(g => kv(`${S.inv[g]} ${goods[g].name}`, `paid ${usd(S.cost[g])} each`)).join('') : '<p class="dim">Nothing to sell in your pockets.</p>'}${S.mode === 'classic' && G.gunCount(S) ? kv('Guns', G.gunCount(S)) : guns.map(i => kv(G.GUNS[i].name, S.guns[i])).join('')}${S.crew ? kv('Runners', `${S.crew}, carrying ${S.crew * 10} more`) : ''}${S.sk && G.stockValue(S) ? kv('Shares', usd(G.stockValue(S))) : ''}${Object.keys(S.stash).map(g => kv(`${goods[g].name} in the Boyle Heights stash`, S.stash[g])).join('')}</div>
        ${S.tips.length ? `<div>${S.tips.map(t => `<p>Tip: ${G.tipText(S, t)}</p>`).join('')}</div>` : ''}
        <div>${kv('Net worth, not counting goods', usd(n))}${kv('Standing', G.rank(n))}${kv('Trading profit so far', usd(S.stats.profit))}</div>`;
    },
    shark() {
      return head('Loan shark') + `<p>You owe <b>${usd(S.debt)}</b>. It grows ${(G.debtRate(S) * 100).toFixed(1).replace('.0', '')}% every day.${S.mode === 'modern' ? ' Past day 12 he sends collectors.' : ''}</p>` + seg([['repay', 'Pay back'], ['borrow', 'Borrow']]) + picker(limit(), 'Amount in dollars') + confirm() + (V.side === 'borrow' ? `<p class="dim">Up to $5,000 a visit${S.mode === 'modern' ? ', and never more than $25,000 owed' : ''}.</p>` : '');
    },
    bank() {
      return head('Bank') + `<p>You have <b>${usd(S.bank)}</b> here. It earns ${S.mode === 'classic' ? 6 : 5}% a day, and muggers can't touch it.</p>` + seg([['in', 'Deposit'], ['out', 'Withdraw']]) + picker(limit(), 'Amount in dollars') + confirm();
    },
    stash() {
      const o = V.side === 'in' ? S.inv : S.stash;
      if (!o[V.g]) { V.g = Object.keys(o)[0]; V.n = limit(); }
      return head('Stash') + `<p class="dim">Goods here take no pockets and the police can't find them on you.${S.mode === 'modern' ? ' Small chance of a break-in.' : ''} Collect them before the last day.</p>` + seg([['in', 'Leave goods'], ['out', 'Take goods']]) + (V.g ? goodPick(o) + picker(limit(), 'Quantity') + confirm() : `<p>${V.side === 'in' ? 'Your pockets are empty.' : 'The stash is empty.'}</p>`);
    },
    guns() {
      const slots = S.crew + 2, n = G.gunCount(S);
      return head('Gun shop') + `<p class="dim">You can carry ${slots} (${n} now). Each takes ${G.GUN_SPACE} pockets. More runners, more hands.</p><div>${G.GUNS.map((g, i) => `<div class="kv" style="align-items:center"><span><b style="text-align:left">${g.name}</b><br><span class="dim">Damage ${g.dmg}${S.guns[i] ? `, you have ${S.guns[i]}` : ''}</span></span><span class="row" style="flex:none">${S.guns[i] ? `<button class="btn" data-a="do" data-t="sellgun" data-i="${i}">Sell ${short(Math.floor(G.gunPrice(S, i) / 2))}</button>` : ''}<button class="btn blk" data-a="do" data-t="gun" data-i="${i}" ${S.cash < G.gunPrice(S, i) || G.free(S) < G.GUN_SPACE || n >= slots ? 'disabled' : ''}>${usd(G.gunPrice(S, i))}</button></span></div>`).join('')}</div>`;
    },
    pub() {
      const c = G.crewPrice(S), t = G.tipPrice(S);
      return head('The pub') + energy() + note() + train('pub') + `<div><b style="font-size:18px">Arm wrestling</b><p class="dim">Your strength gives you a ${Math.round(G.wrestleOdds(S) * 100)}% chance. Even money.</p></div><button class="btn blk" data-a="wrestle" ${!S.energy || S.cash < G.wrestleStake(S) ? 'disabled' : ''}>Put ${usd(G.wrestleStake(S))} on yourself</button><div><b style="font-size:18px">Hire a runner</b><p class="dim">Ten more pockets, and they take a bullet before you do. You have ${S.crew} of 10.</p></div><button class="btn blk" data-a="do" data-t="hire" ${S.cash < c || S.crew >= 10 ? 'disabled' : ''}>Hire for ${usd(c)}</button>
        <div><b style="font-size:18px">Buy the bartender a drink</b><p class="dim">They hear about busts and shipments up to three days early, and they are never wrong.</p></div><button class="btn blk" data-a="do" data-t="tip" ${S.cash < t || S.day === S.days ? 'disabled' : ''}>Get a tip for ${usd(t)}</button>${S.tips.map(x => `<p>${G.tipText(S, x)}</p>`).join('')}`;
    },
    doctor() {
      const p = G.doctorPrice(S);
      return head('Doctor') + (S.hp >= G.maxHp(S) ? '<p>You are in perfect health. The doctor is almost disappointed.</p>' : `<p>Health ${S.hp} of ${G.maxHp(S)}. No questions, no paperwork.</p><button class="btn blk" data-a="do" data-t="doctor" ${S.cash < p ? 'disabled' : ''}>Full health for ${usd(p)}</button>`);
    },
    menu() {
      return head('Menu') + `<button class="btn" data-a="how">How to play</button>${S && !home ? '<button class="btn" data-a="tour">Take the quick tour</button>' : ''}<button class="btn" data-a="scores">High scores</button><button class="btn" data-a="sound">Sound: ${D.sound ? 'on' : 'off'}</button>${S && !home ? '<button class="btn" data-a="home">Save and go to title</button><button class="btn go" data-a="quit">Abandon this run</button>' : ''}`;
    },
    quit() { return head('Abandon this run?') + `<p>You are on day ${S.day}. This run won't be scored.</p><div class="row"><button class="btn" data-a="close">Keep playing</button><button class="btn go" data-a="drop">Abandon</button></div>`; },
    finish() {
      const left = G.carried(S), hid = Object.keys(S.stash).length;
      return head('Cash out?') + `<p>${left ? `You still hold ${left} goods. They count for nothing.` : 'Your pockets are empty.'}${hid ? ' So does whatever is in the stash.' : ''}</p>${kv('Final net worth', usd(G.net(S)))}<div class="row"><button class="btn" data-a="close">Not yet</button><button class="btn go" data-a="end">Cash out</button></div>`;
    },
    how() {
      return head('How to play') + `<div class="how"><p><b>Buy low, ride, sell high.</b> Every ride costs a day and every market is different. The dot beside each price shows where it sits in its usual range.</p><p><b>Pay the shark.</b> You start with $2,000 and a debt that grows 10% a day. He, the bank and your stash are all in Boyle Heights.</p><p><b>Watch the news.</b> Red means a price has gone through the roof. Green means it has crashed.</p><p><b>Mind the heat.</b> In Modern, big sales draw police. Lie low by staying put for a day. Runners and guns help; so does running.</p><p><b>Build yourself up.</b> In Modern you get energy each day to train, work or gamble. Strength, toughness, agility, smarts and charm each change how the game plays. A better apartment gives you more energy.</p><p><b>Talk to people.</b> Strangers stop you on the train, and once a day you can spend energy to find somebody yourself. Your skills change your odds, and some people come back days later.</p><p><b>Karma remembers.</b> Help people and the city looks after you. Rob, shoot and look away, and it fears you, but the police take an interest. See yours under You.</p><p><b>Only money counts.</b> On the last day, sell everything, then cash out. Your score is cash, bank and shares, minus debt.</p><p><b>Stocks</b> trade once a day in Modern, from anywhere. Water is steady. Hypehouse is not. Smarts gives you a read on tomorrow.</p><p><b>Classic '84</b> has six goods, six stops, no heat, no skills and the old odds, including the weed you really shouldn't smoke.</p></div>`;
    },
    scores() {
      const r = D.scores.slice(0, 10), name = x => x.daily ? 'Daily' : x.mode === 'classic' ? "Classic '84" : x.days > 30 ? 'Long haul' : 'Modern';
      return head('High scores') + (r.length ? `<ol>${r.map(x => `<li class="kv"><span>${name(x)}${x.dead ? `, died day ${x.day}` : ''}</span><b>${usd(x.n)}</b></li>`).join('')}</ol><p class="dim">Saved on this device.</p>` : '<p>No finished runs yet.</p>');
    }
  };

  /* ---------- title and end ---------- */
  function titleScreen() {
    const modes = [['modern', 'Modern', '30 days, 12 goods, 8 stops. Stocks, skills, karma and people to meet.'], ['classic', "Classic '84", '30 days, 6 goods, 6 stops. The old rules and the old odds.'], ['long', 'Long haul', 'Modern rules over 60 days.']];
    const best = D.scores[0], done = D.scores.find(x => x.daily === localDay());
    return `<div class="title"><div style="height:env(safe-area-inset-top,0px);flex:none"></div><div class="scene">${A.scene(3, { name: 'Downtown Los Angeles', color: '#d62828', b: 'X' }, true)}</div><div class="pad"><h1>Crosstown</h1><p class="lede">Thirty days, $2,000 and a loan shark who can count. Buy low, ride the Metro, sell high.${best ? ` Your best is ${usd(best.n)}.` : ''}</p>
      ${S && !S.over ? `<button class="btn go" data-a="resume">Continue, day ${S.day} of ${S.days}</button>` : ''}
      <div class="mode" role="group" aria-label="Rules">${modes.map(m => `<button data-a="mode" data-m="${m[0]}" aria-pressed="${preset === m[0]}">${m[1]}</button>`).join('')}</div><p class="about">${modes.find(m => m[0] === preset)[2]}</p>
      <button class="btn ${S && !S.over ? '' : 'go'}" data-a="new">${S && !S.over ? 'Start over with these rules' : 'Start'}</button>
      <div class="row"><button class="btn" data-a="daily">${done ? 'Daily again' : 'Daily run'}</button><button class="btn" data-a="menu">Menu</button></div><p style="font-size:14px;color:#b9adb2">The daily run gives everyone the same city today.</p></div></div>`;
  }
  function endScreen() {
    const n = S.over.net, sc = G.score(n), h = S.hist, hi = Math.max(...h, 1), lo = Math.min(...h, 0), x = i => 4 + i / Math.max(1, h.length - 1) * 352, y = v => 108 - (v - lo) / (hi - lo) * 100;
    const mine = D.scores.filter(z => z.mode === S.mode && z.days === S.days), place = mine.findIndex(z => z.id === S.seed && z.n === n) + 1;
    return `<div class="title"><div class="pad" style="padding-top:calc(env(safe-area-inset-top,0px) + 28px);gap:16px"><p class="lede">${S.over.how}${S.over.dead ? ` You made it to day ${S.day}.` : ''}</p><h1>${G.rank(n)}</h1><p class="big">${usd(n)}</p>
      <svg viewBox="0 0 360 116" role="img" aria-label="Net worth by day"><path d="M4 ${y(0)}H356" stroke="#5c5156" stroke-dasharray="3 5"/><path d="M${h.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}" fill="none" stroke="#ff6b61" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(h.length - 1)}" cy="${y(h[h.length - 1])}" r="6" fill="#fff"/></svg>
      <p style="font-size:14px;color:#cbc0c4;margin-top:-8px">Net worth by day, counting goods at what you paid</p>
      <div style="--line:#40363b">${kv("Score, by the 1984 scale", `${sc} of 100`)}${place ? kv('Your ranking for these rules', `${place} of ${mine.length}`) : ''}${kv('Trades', S.stats.trades)}${S.stats.stocks ? kv('Stock profit', usd(S.stats.stocks)) : ''}${S.stats.best ? kv('Best sale', `${usd(S.stats.best)}<br><span style="font-weight:400;font-size:14px">${S.stats.bestText}</span>`) : ''}${S.stats.wins ? kv('Shootouts won', S.stats.wins) : ''}${S.sk ? kv('Karma', `${G.karmaName(S)}, ${S.karma > 0 ? '+' : ''}${S.karma}`) : ''}</div>
      <button class="btn go" data-a="again">Play again</button><div class="row"><button class="btn" data-a="copy">Copy result</button><button class="btn" data-a="home">Title</button></div></div></div>`;
  }

  /* ---------- the quick tour: a spotlight on the real screen ---------- */
  let at = -1;
  const TOUR = [
    ['main .good', 'This is the market', 'Tap a price to buy or sell. The dot shows if it is cheap (left) or expensive (right) for that item. Buy left, sell right.'],
    ['.sv', 'Places in this neighborhood', 'You owe a loan shark, and it grows every day. Pay him back in Boyle Heights. Other stops have a gym, a casino, a college and more.'],
    ['.meters', 'Keep an eye on these', 'Pockets limit what you can carry.', ' Big sales raise heat, which brings police. Energy is for training, work and talking to people.'],
    ['[data-a=stocks]', 'Stocks', 'Have spare cash? Buy shares from anywhere. They change price every day.'],
    ['[data-a=ride]', 'Then take the Metro', 'Each ride uses up a day and every stop has its own prices. Sell everything before the last day. Good luck.']
  ];
  const offer = () => { if (!D.tour && !S.q.length && !S.over && S.day === 1) V = { k: 'tour' }; };
  function coach() {
    const old = $('#coach'); if (old) old.remove();
    const steps = TOUR.filter(t => $(t[0])), t = steps[at];
    app.inert = !!t; if (!t) { at = -1; return; }
    const el = $(t[0]), box = app.getBoundingClientRect(), r = el.getBoundingClientRect(), low = r.top > innerHeight / 2, d = document.createElement('div');
    d.id = 'coach';
    d.innerHTML = `<div class="spot" style="left:${r.left - 4}px;top:${r.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px"></div><div class="tipbox" role="dialog" aria-labelledby="tour-t" style="left:${box.left + 16}px;width:${box.width - 32}px;${low ? `bottom:${innerHeight - r.top + 18}px` : `top:${r.bottom + 18}px`}"><b id="tour-t">${t[1]}</b><p>${t[2]}${S.sk && t[3] ? t[3] : ''}</p><div class="row"><button class="btn" data-a="stop">${at + 1 < steps.length ? 'Skip' : 'Close'}</button><button class="btn go" data-a="${at + 1 < steps.length ? 'next' : 'stop'}">${at + 1 < steps.length ? `Next (${at + 1} of ${steps.length})` : 'Start playing'}</button></div></div>`;
    document.body.append(d); d.querySelector('.go').focus({ preventScroll: true });
  }
  addEventListener('resize', () => { if (at >= 0) coach(); });
  // Touch or hover a stock line to read any day
  function inspect(e) {
    const c = e.target.closest && e.target.closest('.chart'); if (!c || !V || V.k !== 'stock') return;
    const v = c.dataset.v.split(','), p = c.dataset.p.split(',').map(x => x.split(' ')), b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 358;
    const i = Math.max(0, Math.min(v.length - 1, Math.round((x - 10) / 338 * (v.length - 1)))), g = c.querySelector('.cross'), day = +c.dataset.first + i;
    g.setAttribute('transform', `translate(${p[i][0]} 0)`); g.firstChild.setAttribute('opacity', 1); g.lastChild.setAttribute('cy', p[i][1]);
    $('#tip').textContent = `${day === S.day ? 'Today' : day > 0 ? `Day ${day}` : `${S.day - day} days ago`}: ${usd(+v[i])}`;
  }
  document.addEventListener('pointermove', inspect); document.addEventListener('pointerdown', inspect);

  /* ---------- input ---------- */
  function open(k, more = {}) { V = Object.assign({ k, n: 0 }, more); sheet(); }
  const ON = {
    close() { V = null; sheet(); },
    menu() { open('menu'); }, how() { open('how'); }, scores() { open('scores'); }, coat() { open('coat'); }, finish() { open('finish'); },
    sound() { D.sound = !D.sound; save(); sfx('tap'); sheet(); },
    trade(d) { const side = S.inv[d.g] ? 'sell' : 'buy'; open('trade', { g: d.g, side }); V.n = limit(); sheet(); },
    sv(d) { const side = { shark: 'repay', bank: 'in', casino: 'red', stash: Object.keys(S.inv).length ? 'in' : 'out' }[d.k]; open(d.k, { side }); if (d.k === 'shark') { V.n = limit(); sheet(); } },
    ride() { open('ride', { to: null }); },
    side(d) { const bet = V.n; V.side = d.s; V.n = V.k === 'casino' ? bet : 0; if (V.k !== 'bank' && V.k !== 'casino' && d.s !== 'sbuy' && !(V.k === 'shark' && d.s === 'borrow')) V.n = limit(); sheet(); },
    pick(d) { V.g = d.g; V.n = limit(); sheet(); },
    step(d) { const unit = ['bank', 'shark', 'casino'].includes(V.k) ? 100 : 1; setN(V.n + unit * d.d); },
    part(d) { setN(limit() * d.f); },
    train(d) { if (act({ t: 'train', at: d.at, k: d.k }, 'buy')) { const x = S.sk[d.k]; V.note = S.last.up ? `${G.SKILLS[d.k].name} is now ${x.lv}.` : 'Good session. Getting there.'; if (S.last.up) sfx('good'); redraw(); } },
    work(d) { if (act({ t: 'work', at: d.at }, 'sell')) { V.note = `Shift done. ${usd(S.last.pay)} earned.`; redraw(); } },
    stocks() { open('stocks'); },
    stock(d) { open('stock', { i: +d.i, side: S.port[d.i] ? 'ssell' : 'sbuy' }); },
    skip() { D.tour = true; save(); V = null; draw(); },
    tour() { D.tour = true; save(); V = null; draw(); at = 0; coach(); },
    next() { at++; coach(); }, stop() { at = -1; coach(); },
    talk() { if (act({ t: 'talk' }, 'tap')) draw(); },
    deed(d) {
      if (!act({ t: d.t }, 'tap')) return;
      const l = S.last;
      V.note = d.t === 'rob' ? (l.win ? `You get ${usd(l.n)}. They don't chase you.` : 'They fight back. You lose 15 health.') : d.t === 'donate' ? `${usd(l.n)} buys a lot of soup.` : 'Forty bowls served. Someone calls you sweetheart.';
      sfx(d.t === 'rob' ? (l.win ? 'sell' : 'bad') : 'good'); redraw();
    },
    wrestle() { if (act({ t: 'wrestle' })) { V.note = S.last.win ? `You win ${usd(S.last.n)}.` : `Your arm hits the table. ${usd(S.last.n)} gone.`; sfx(S.last.win ? 'good' : 'bad'); redraw(); } },
    confirm() {
      const n = V.n; let a, snd = 'tap';
      if (V.k === 'stock') {
        const b = V.side === 'sbuy'; if (act({ t: V.side, i: V.i, n }, b ? 'buy' : 'sell')) { V.note = `${b ? 'Bought' : 'Sold'} ${n.toLocaleString('en-US')} ${n > 1 ? 'shares' : 'share'}.`; V.n = 0; redraw(); }
        return;
      }
      if (V.k === 'casino') {
        if (act({ t: 'bet', on: V.side, n })) { const l = S.last; V.hit = l.hit; V.spin = true; V.note = `${l.hit[0].toUpperCase() + l.hit.slice(1)}. ${l.win ? `You win ${usd(l.n)}.` : `You lose ${usd(l.n)}.`}`; V.n = Math.min(V.n, limit()); sfx(l.win ? 'good' : 'bad'); redraw(); V.spin = false; }
        return;
      }
      if (V.k === 'trade') { a = { t: !S.prices[V.g] ? 'dump' : V.side, g: V.g, n }; snd = V.side === 'buy' ? 'buy' : 'sell'; }
      if (V.k === 'bank') a = { t: V.side === 'in' ? 'deposit' : 'withdraw', n };
      if (V.k === 'shark') a = { t: V.side, n };
      if (V.k === 'stash') a = { t: V.side === 'in' ? 'stash' : 'unstash', g: V.g, n };
      if (act(a, snd)) { V = null; const y = $('main').scrollTop; draw(); if ($('main')) $('main').scrollTop = y; }
    },
    do(d) { const a = { t: d.t }; if (d.i !== undefined) a.i = +d.i; if (act(a, 'buy')) { if (d.t === 'doctor') V = null; draw(); } },
    go() { const to = V.to; if (act({ t: 'travel', to }, 'ride')) { V = null; ride(); } },
    ans(d) { if (act({ t: 'answer', yes: !!d.y, i: +d.i || 0 }, 'tap')) { offer(); draw(); } },
    fight(d) { const hp = S.hp; if (act({ t: 'fight', how: d.h }, d.h === 'shoot' ? 'shot' : 'tap')) { if (!S.over && S.hp < hp) sfx('bad'); draw(); } },
    end() { if (act({ t: 'finish' })) { V = null; draw(); } },
    home() { home = true; if (S && S.over) S = null; V = null; draw(); },
    resume() { home = false; draw(); }, quit() { open('quit'); }, drop() { S = null; V = null; home = true; save(); draw(); },
    mode(d) { preset = d.m; D.mode = preset; save(); const t = $('.title').scrollTop; draw(); $('.title').scrollTop = t; },
    new() { start(false); }, daily() { start(true); },
    again() { if (S.daily) start(true); else start(false); },
    copy(d, b) {
      const t = `Crosstown${S.daily ? ' daily ' + S.daily : ''}: ${usd(S.over.net)}, ${G.rank(S.over.net)}, score ${G.score(S.over.net)}/100`;
      const done = ok => { b.textContent = ok ? 'Copied' : "Couldn't copy"; };
      if (native) { post({ t: 'copy', data: t }); done(true); } else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => done(true), () => done(false)); else done(false);
    }
  };
  // Refresh behind an open sheet without losing the reader's place.
  function redraw() { const y = dlg.scrollTop, m = $('main') ? $('main').scrollTop : 0; draw(); dlg.scrollTop = y; if ($('main')) $('main').scrollTop = m; }
  // The train crosses first; whatever happened on the ride is shown once it has gone.
  function ride() {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    moving = !still; dlg.open && dlg.close(); dlg.innerHTML = '';
    if (S.over) { moving = false; return draw(); }
    app.innerHTML = gameScreen(); moving = false;
    if (S.q.length || S.fight) { app.inert = true; setTimeout(() => { app.inert = false; sfx(S.fight ? 'bad' : S.q[0].tone === 'bad' ? 'bad' : S.q[0].k === 'story' ? 'tap' : 'good'); sheet(); }, still ? 0 : 900); }
  }
  function tapped(e) {
    const st = e.target.closest('.st');
    if (st) { V.to = +st.dataset.to; sfx('tap'); const y = dlg.scrollTop; sheet(); dlg.scrollTop = y;  const again = $(`.st[data-to="${V.to}"]`); if (e.type === 'keydown' && again) again.focus(); return; }
    const b = e.target.closest('[data-a]');
    if (b && !b.disabled) ON[b.dataset.a](b.dataset, b);
    else if (e.target === dlg && !dlg.dataset.lock) ON.close();
  }
  document.addEventListener('click', tapped);
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.st')) { e.preventDefault(); tapped(e); } });
  document.addEventListener('input', e => { if (e.target.id === 'slide') setN(+e.target.value, e.target); if (e.target.id === 'amount') setN(+e.target.value.replace(/\D/g, ''), e.target); });
  document.addEventListener('focusin', e => { if (e.target.id === 'amount') e.target.select(); });
  dlg.addEventListener('cancel', e => { e.preventDefault(); if (!dlg.dataset.lock) ON.close(); });

  /* ---------- boot ---------- */
  function boot(kept) {
    const g = kept && kept.S ? kept.S : D.game;
    S = g && g.v === 1 ? G.upgrade(g) : null; preset = D.mode || 'modern';
    home = kept && kept.S ? kept.home : true;
    draw();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ S, home }));
  if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
}
