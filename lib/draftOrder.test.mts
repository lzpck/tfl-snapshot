// Rodar: node --test lib/draftOrder.test.mts
import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDraftOrder } from './draftOrder.ts';

// 10 times: 1..4 fora dos playoffs (rosterId 1 = pior campanha ... 4), 5..10 nos playoffs
const teams = Array.from({ length: 10 }, (_, i) => ({
  rank: 0, rosterId: i + 1, ownerId: `o${i + 1}`, displayName: `T${i + 1}`,
  wins: i, losses: 0, ties: 0, pointsFor: i, pointsAgainst: 0, ppts: 100 - i, // Max PF menor = rosterId maior
}));
const m = (r: number, t1: number | null, t2: number | null, w: number | null = null, l: number | null = null, p?: number) =>
  ({ r, m: 0, t1, t2, w, l, p });
const view = (b: ReturnType<typeof m>[]) =>
  computeDraftOrder(teams, b).map(s => `${s.team.rosterId}:${s.first}-${s.last}`).join(' ');

test('sem jogos decididos: fora dos playoffs exato, 6 vivos na faixa 5-10', () => {
  const b = [m(1, 5, 6), m(1, 7, 8), m(2, 9, null), m(2, 10, null), m(3, null, null, null, null, 1), m(3, null, null, null, null, 3)];
  assert.equal(view(b), '1:1-1 2:2-2 3:3-3 4:4-4 10:5-10 9:5-10 8:5-10 7:5-10 6:5-10 5:5-10');
});

test('um jogo das quartas decidido: perdedor fica na faixa 5-6, não em pick exata', () => {
  const b = [m(1, 5, 6, 6, 5), m(1, 7, 8), m(2, 9, 6), m(2, 10, null), m(3, null, null, null, null, 1)];
  assert.match(view(b), /5:5-6/);
});

test('rodadas fechadas: desempate por Max PF e finais exatas', () => {
  const b = [
    m(1, 5, 6, 6, 5), m(1, 7, 8, 8, 7),
    m(2, 9, 6, 9, 6), m(2, 10, 8, 10, 8),
    m(3, 9, 10, 10, 9, 1), m(3, 6, 8, 6, 8, 3),
  ];
  // QF: 5 e 7 (Max PF menor escolhe antes: 7 antes de 5), SF: 6 e 8, final: vice 9, campeão 10
  assert.equal(view(b), '1:1-1 2:2-2 3:3-3 4:4-4 7:5-5 5:6-6 8:7-7 6:8-8 9:9-9 10:10-10');
});
