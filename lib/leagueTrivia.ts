import type { HistoricalMatch, SeasonData } from '@/app/history/types';

export interface Trivia {
  label: string;
  text: string;
}

const pts = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pts2 = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MIN_RIVAL_GAMES = 5; // abaixo disso o "freguês" é só sorte
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Curiosidades da liga, calculadas só com os dados já carregados (temporada regular). */
export function buildTrivia(seasons: SeasonData[], matches: HistoricalMatch[]): Trivia[] {
  const out: Trivia[] = [];

  // Campeão com a pior campanha
  const champs = seasons.filter(s => s.champion);
  const worst = champs.reduce<SeasonData | null>((w, s) => {
    const c = s.champion!;
    const wc = w?.champion;
    return !wc || c.wins - c.losses < wc.wins - wc.losses ? s : w;
  }, null);
  if (worst?.champion && worst.champion.wins < worst.champion.losses) {
    const c = worst.champion;
    out.push({
      label: 'Campeão improvável',
      text: `${c.displayName} levou o título de ${worst.year} com campanha de ${c.wins}-${c.losses}${c.ties ? `-${c.ties}` : ''} na temporada regular.`,
    });
  }

  // Título com menos pontos que o vice
  const underdog = champs
    .filter(s => s.runnerUp && s.champion!.pointsFor < s.runnerUp.pointsFor)
    .sort((a, b) => (a.champion!.pointsFor - a.runnerUp!.pointsFor) - (b.champion!.pointsFor - b.runnerUp!.pointsFor))[0];
  if (underdog) {
    const gap = underdog.runnerUp!.pointsFor - underdog.champion!.pointsFor;
    out.push({
      label: 'Título com menos pontos',
      text: `${underdog.champion!.displayName} foi campeão em ${underdog.year} marcando ${pts(gap)} pontos a menos que o vice, ${underdog.runnerUp!.displayName}.`,
    });
  }

  if (matches.length === 0) return out;

  const names = new Map<string, string>();
  const ordered = [...matches].sort((a, b) => parseInt(a.season) - parseInt(b.season) || a.week - b.week);
  ordered.forEach(m => { names.set(m.userA.userId, m.userA.displayName); names.set(m.userB.userId, m.userB.displayName); });
  const name = (id: string) => names.get(id) ?? id;

  // Maior atropelo e jogo mais apertado
  const decided = ordered.filter(m => m.userA.score !== m.userB.score);
  const margin = (m: HistoricalMatch) => Math.abs(m.userA.score - m.userB.score);
  const describe = (m: HistoricalMatch) => {
    const [w, l] = m.userA.score > m.userB.score ? [m.userA, m.userB] : [m.userB, m.userA];
    return `${name(w.userId)} ${pts2(w.score)} x ${pts2(l.score)} ${name(l.userId)} (${m.season}, semana ${m.week})`;
  };
  if (decided.length) {
    const blowout = decided.reduce((a, b) => (margin(b) > margin(a) ? b : a));
    const nail = decided.reduce((a, b) => (margin(b) < margin(a) ? b : a));
    out.push({ label: 'Maior atropelo', text: `${describe(blowout)}: ${pts2(margin(blowout))} pontos de diferença.` });
    out.push({ label: 'Jogo mais apertado', text: `${describe(nail)}: ${pts2(margin(nail))} de diferença.` });
  }

  // Maior sequência de vitórias
  const streak = new Map<string, number>();
  let best = { id: '', n: 0, end: '' };
  for (const m of ordered) {
    for (const id of [m.userA.userId, m.userB.userId]) {
      if (m.winnerUserId === id) {
        const n = (streak.get(id) ?? 0) + 1;
        streak.set(id, n);
        if (n > best.n) best = { id, n, end: m.season };
      } else {
        streak.set(id, 0);
      }
    }
  }
  if (best.n >= 3) {
    out.push({ label: 'Maior sequência', text: `${name(best.id)} venceu ${plural(best.n, 'jogo', 'jogos')} seguidos, até a temporada ${best.end}.` });
  }

  // Maior freguês: par com mais vitórias de um lado
  const wins = new Map<string, number>();
  const games = new Map<string, number>();
  for (const m of ordered) {
    const pair = [m.userA.userId, m.userB.userId].sort().join('|');
    games.set(pair, (games.get(pair) ?? 0) + 1);
    if (m.winnerUserId) {
      const loser = m.winnerUserId === m.userA.userId ? m.userB.userId : m.userA.userId;
      const k = `${m.winnerUserId}|${loser}`;
      wins.set(k, (wins.get(k) ?? 0) + 1);
    }
  }
  let rival: { w: string; l: string; n: number; total: number } | null = null;
  wins.forEach((n, k) => {
    const [w, l] = k.split('|');
    const total = games.get([w, l].sort().join('|')) ?? n;
    if (total < MIN_RIVAL_GAMES) return;
    if (!rival || n > rival.n || (n === rival.n && n / total > rival.n / rival.total)) rival = { w, l, n, total };
  });
  if (rival) {
    const r = rival as { w: string; l: string; n: number; total: number };
    out.push({ label: 'Maior freguês', text: `${name(r.w)} venceu ${name(r.l)} em ${r.n} de ${r.total} confrontos.` });
  }

  return out;
}
