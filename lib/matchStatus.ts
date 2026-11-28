import type { MatchStatus } from './matchups';

interface NflState {
  season?: string;
  season_type: string;
  display_week: number;
}

/** A semana já acabou? Temporada passada, fora da temporada regular, ou semana anterior à atual da NFL. */
export function isWeekClosed(week: number, nfl: NflState, leagueSeason?: string): boolean {
  return (
    Number(leagueSeason) < Number(nfl.season) ||
    nfl.season_type === 'post' ||
    nfl.season_type === 'off' ||
    week < nfl.display_week
  );
}

/** O Sleeper só entrega pontos: sem pontos = agendado; com pontos, final só se a semana fechou. */
export function matchStatus(hasPoints: boolean, closed: boolean): MatchStatus {
  return !hasPoints ? 'scheduled' : closed ? 'final' : 'in_progress';
}
