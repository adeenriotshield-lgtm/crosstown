// Turns the original game's conversations into C++. Run: node stories.js  (after changing src/stories.js)
const p = require('path'), { WHO, STORIES } = require('../../street/stories.js'), SK = ['str', 'tough', 'agi', 'smarts', 'charm'];
const q = s => JSON.stringify(s).replace(/[^\x20-\x7e]/g, c => { throw Error('plain text only: ' + c); }), sk = k => k ? SK.indexOf(k) : -1, who = Object.keys(WHO);
let o = '// Made by ArtTools/stories.js from src/stories.js. Do not edit by hand.\n#include "CtRules.h"\n\nnamespace Ct\n{\n';
o += `\tconst std::vector<Person> People = {\n${who.map(k => `\t\t{${q(WHO[k].n)}, 0x${WHO[k].top.slice(1)}},`).join('\n')}\n\t};\n`;
// kept as functions, one for each conversation, so no single initializer gets too big for the compiler
const ids = Object.keys(STORIES); let calls = '';
for (const id of ids) {
  const t = STORIES[id], N = Object.keys(t.nodes);
  o += `\tstatic Story ${id}_()\n\t{\n\t\tStory S; S.Id = ${q(id)}; S.Who = ${who.indexOf(t.who)}; S.At = {${(t.at || []).join(', ')}};${t.debt ? ' S.Debt = true;' : ''}${t.after ? ` S.After = ${q(t.after[0])}; S.Wait = ${t.after[1]};` : ''}${t.pct ? ` S.Pct = ${t.pct};` : ''}${t.min ? ` S.Min = ${t.min};` : ''}\n\t\tS.Nodes.resize(${N.length});\n`;
  N.forEach((n, i) => {
    const x = t.nodes[n], f = [];
    for (const [k, v] of Object.entries(x)) {
      if (k === 'x') f.push(`N.Text = ${q(v)};`); else if (k === 'c') continue; else if (k === 'xp') f.push(`N.Xp = ${sk(v)};`); else if (k === 'flag') f.push(`N.Flag = ${q(v)};`);
      else if (['cash', 'karma', 'hp', 'heat', 'coat', 'crew', 'tip', 'goods', 'lose', 'debt'].includes(k)) f.push(`N.${k[0].toUpperCase() + k.slice(1)} = ${v};`); else throw Error(k);
    }
    o += `\t\t{ StoryNode& N = S.Nodes[${i}]; ${f.join(' ')}`;
    for (const c of x.c || []) {
      const at = k => { const r = N.indexOf(k); if (r < 0) throw Error(id + ' ' + k); return r; }, nk = Object.keys(c.need || {})[0];
      o += `\n\t\t\t{ Choice C; C.Text = ${q(c.t)};${c.go ? ` C.Go = ${at(c.go)};` : ''}${c.pay ? ` C.Pay = ${c.pay};` : ''}${nk ? ` C.NeedSkill = ${nk === 'karma' ? 5 : sk(nk)}; C.Need = ${c.need[nk]};` : ''}${c.roll ? ` C.Roll = true; C.Skill = ${sk(c.roll.k)}; C.Base = ${c.roll.base}; C.Per = ${c.roll.per}; C.Ok = ${at(c.roll.ok)}; C.No = ${at(c.roll.no)};` : ''} N.Choices.push_back(C); }`;
    }
    o += ' }\n';
  });
  o += '\t\treturn S;\n\t}\n'; calls += `${id}_(), `;
}
o += `\tconst std::vector<Story>& Stories() { static const std::vector<Story> All = {${calls.slice(0, -2)}}; return All; }\n}\n`;
require('fs').writeFileSync(p.join(__dirname, '../Source/Crosstown/Core/CtStories.cpp'), o); console.log(ids.length, 'conversations');
