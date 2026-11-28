import assert from 'node:assert/strict';
import { buildTrivia } from './leagueTrivia.ts';

const u = (userId: string, score: number) => ({ userId, displayName: userId.toUpperCase(), score });
const m = (season: string, week: number, a: ReturnType<typeof u>, b: ReturnType<typeof u>) => ({
  season, week, userA: a, userB: b,
  winnerUserId: a.score === b.score ? null : a.score > b.score ? a.userId : b.userId,
});
const champ = (name: string, wins: number, losses: number, pointsFor: number) =>
  ({ rosterId: 1, displayName: name, wins, losses, ties: 0, pointsFor });
const season = (year: string, champion: ReturnType<typeof champ>, runnerUp: ReturnType<typeof champ>) =>
  ({ year, leagueId: year, champion, runnerUp, standings: [] });

// vazio: sem dados, sem recordes
assert.deepEqual(buildTrivia([], []), []);

// campeão 6-7 que fez menos pontos que o vice aparece nas duas curiosidades; 7-7 não é improvável
const bad = buildTrivia([season('2025', champ('X', 6, 7, 100), champ('Y', 9, 4, 150))], []);
assert.deepEqual(bad.map(t => t.label), ['Campeão improvável', 'Título com menos pontos']);
assert.equal(buildTrivia([season('2025', champ('X', 7, 7, 200), champ('Y', 9, 4, 150))], []).length, 0);

// sequência: empate zera, e freguês exige 5 jogos
const games = [
  m('2024', 1, u('a', 10), u('b', 5)), m('2024', 2, u('a', 10), u('b', 5)), m('2024', 3, u('a', 10), u('b', 5)),
  m('2024', 4, u('a', 7), u('b', 7)), m('2024', 5, u('a', 10), u('b', 5)),
];
const t = buildTrivia([], games);
assert.match(t.find(x => x.label === 'Maior sequência')!.text, /A venceu 3 jogos/);
assert.match(t.find(x => x.label === 'Maior freguês')!.text, /A venceu B em 4 de 5/);
// freguês: com só 4 jogos entre os dois, não aparece
assert.equal(buildTrivia([], games.slice(0, 4)).find(x => x.label === 'Maior freguês'), undefined);
console.log('ok');
