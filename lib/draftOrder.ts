import type { SleeperBracketMatch, Team } from './sleeper';

export type Phase = 'alive' | 'qf' | 'sf' | 'runnerUp' | 'champion';

export interface DraftSlot {
  team: Team;
  phase?: Phase; // undefined = fora dos playoffs
  first: number; // primeira pick possível (1-based)
  last: number;  // última pick possível; first === last quando a posição já é exata
}

/**
 * Ordem do draft: pior campanha escolhe primeiro (fora dos playoffs, por recorde);
 * quem avança mais nos playoffs escolhe depois, com desempate por Max PF.
 * Enquanto uma rodada tem jogo sem resultado, os times daquela fase e os vivos
 * recebem uma faixa de picks em vez de uma posição exata.
 */
export function computeDraftOrder(teams: Team[], bracket: SleeperBracketMatch[]): DraftSlot[] {
  const maxRound = bracket.length > 0 ? Math.max(...bracket.map(m => m.r)) : 0;
  // p != 1 são jogos de 3º/5º lugar: não mudam a fase (seus times já saíram da semi/quartas).
  const main = bracket.filter(m => !m.p || m.p === 1);

  const phase = new Map<number, Phase>();
  bracket.forEach(m => {
    if (m.t1) phase.set(m.t1, 'alive');
    if (m.t2) phase.set(m.t2, 'alive');
  });
  main.forEach(m => {
    if (m.r === maxRound) {
      if (m.w) phase.set(m.w, 'champion');
      if (m.l) phase.set(m.l, 'runnerUp');
    } else if (m.l) {
      phase.set(m.l, m.r === maxRound - 1 ? 'sf' : 'qf');
    }
  });

  const recordSort = (a: Team, b: Team) => a.wins !== b.wins ? a.wins - b.wins : a.pointsFor - b.pointsFor;
  const maxPfSort = (a: Team, b: Team) => a.ppts - b.ppts;
  const bucket = (ph?: Phase) =>
    teams.filter(t => phase.get(t.rosterId) === ph).sort(ph === undefined ? recordSort : maxPfSort);

  const out = bucket(undefined);
  // Uma rodada de eliminação só está "fechada" quando todos os jogos dela têm perdedor.
  const tiers = ([['qf', maxRound - 2], ['sf', maxRound - 1]] as const).map(([ph, round]) => ({
    ph,
    size: main.filter(m => m.r === round).length,
    teams: bucket(ph),
  }));

  const slots: DraftSlot[] = out.map((team, i) => ({ team, first: i + 1, last: i + 1 }));
  const total = teams.length;
  let next = out.length + 1;
  let openStart = 0; // primeira pick da primeira rodada incompleta (0 = nenhuma)
  const pending: DraftSlot[] = []; // eliminados de rodadas abertas + vivos

  tiers.forEach(t => {
    const complete = !openStart && t.teams.length === t.size;
    if (complete) {
      t.teams.forEach((team, i) => slots.push({ team, phase: t.ph, first: next + i, last: next + i }));
    } else {
      const start = next;
      openStart ||= start;
      t.teams.forEach(team => pending.push({ team, phase: t.ph, first: start, last: start + t.size - 1 }));
    }
    next += t.size;
  });

  const finals = [...bucket('runnerUp'), ...bucket('champion')];
  // Vivos ainda podem cair em qualquer pick da primeira rodada aberta até a última sem final decidida.
  const aliveFirst = openStart || next;
  const aliveLast = total - finals.length;
  bucket('alive').forEach(team => pending.push({ team, phase: 'alive', first: aliveFirst, last: aliveLast }));
  slots.push(...pending);
  finals.forEach((team, i) => {
    const pos = total - finals.length + 1 + i;
    slots.push({ team, phase: phase.get(team.rosterId), first: pos, last: pos });
  });
  return slots;
}
