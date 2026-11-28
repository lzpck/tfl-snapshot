// Rodar: node --test lib/matchStatus.test.mts
import test from 'node:test';
import assert from 'node:assert/strict';
import { isWeekClosed, matchStatus } from './matchStatus.ts';

const nfl = { season: '2026', season_type: 'regular', display_week: 12 };

test('semana atual com pontos fica em andamento, nunca final', () => {
  assert.equal(matchStatus(true, isWeekClosed(12, nfl, '2026')), 'in_progress');
});
test('semana passada com pontos é final; sem pontos é agendada', () => {
  assert.equal(matchStatus(true, isWeekClosed(11, nfl, '2026')), 'final');
  assert.equal(matchStatus(false, isWeekClosed(11, nfl, '2026')), 'scheduled');
});
test('temporada passada e fim da NFL fecham todas as semanas', () => {
  assert.equal(isWeekClosed(17, nfl, '2025'), true);
  assert.equal(isWeekClosed(14, { ...nfl, season_type: 'off', display_week: 1 }, '2026'), true);
  assert.equal(isWeekClosed(14, { ...nfl, season_type: 'post', display_week: 1 }, '2026'), true);
});
