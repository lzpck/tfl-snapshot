import Link from 'next/link';
import { AllTimeRow } from '../types';
import { avgPf, games, keyOf, winPct } from '@/lib/allTime';
import { TrophyIcon } from '@heroicons/react/24/solid';

export function AllTimeTable({ rows, leagueType }: { rows: AllTimeRow[]; leagueType: string }) {
  if (rows.length === 0) return <div className="p-8 text-center text-text-muted">Nenhum dado disponível</div>;

  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-left">
          <caption className="sr-only">Ranking histórico dos managers</caption>
          <thead className="bg-surface-hover/50 text-text-muted text-xs uppercase tracking-wider font-semibold border-b border-border">
            <tr>
              <th scope="col" className="px-1.5 sm:px-4 py-3 text-center w-12">#</th>
              <th scope="col" className="px-1.5 sm:px-4 py-3">Manager</th>
              <th scope="col" className="px-1.5 sm:px-4 py-3 text-center">Recorde</th>
              <th scope="col" className="px-1.5 sm:px-4 py-3 text-center text-success" title="Aproveitamento">Aprov.</th>
              <th scope="col" className="hidden sm:table-cell px-1.5 sm:px-4 py-3 text-right" title="Pontos feitos por temporada, em média">PF médio</th>
              <th scope="col" className="hidden sm:table-cell px-1.5 sm:px-4 py-3 text-center">Playoffs</th>
              <th scope="col" className="px-1.5 sm:px-4 py-3 text-center">Títulos</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r, i) => (
              <tr key={r.displayName} className="hover:bg-surface-hover/50 transition-colors">
                <td className="px-1.5 sm:px-4 py-4 text-center text-text-muted font-medium">{i + 1}</td>
                <td className="px-1.5 sm:px-4 py-4">
                  <div className="flex flex-col">
                    <Link href={`/history/${leagueType}/${encodeURIComponent(keyOf(r.displayName))}`} className="text-text font-medium hover:text-text hover:underline">{r.displayName}</Link>
                    <span className="text-xs text-text-muted">
                      {r.seasons} {r.seasons === 1 ? 'temporada' : 'temporadas'}<span className="hidden sm:inline"> · {Math.round(r.pointsFor).toLocaleString('pt-BR')} PF total</span>
                    </span>
                  </div>
                </td>
                <td className="px-1.5 sm:px-4 py-4 text-center text-text font-mono">
                  {games(r) ? `${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ''}` : '—'}
                </td>
                <td className="px-1.5 sm:px-4 py-4 text-center font-bold text-success">
                  {games(r) ? `${(winPct(r) * 100).toFixed(1)}%` : '—'}
                </td>
                <td className="hidden sm:table-cell px-1.5 sm:px-4 py-4 text-right text-text font-mono">
                  {r.statSeasons ? avgPf(r).toFixed(2) : '—'}
                </td>
                <td className="hidden sm:table-cell px-1.5 sm:px-4 py-4 text-center text-text font-mono">
                  {r.playoffAppearances ? `${r.playoffAppearances}x · ${r.playoffWins}-${r.playoffLosses}` : '—'}
                </td>
                <td className="px-1.5 sm:px-4 py-4 text-center">
                  {r.titles ? (
                    <span className="inline-flex items-center gap-1 text-gold font-bold">
                      <TrophyIcon className="w-4 h-4" />{r.titles}
                    </span>
                  ) : (
                    <span className="text-text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sm:hidden px-4 pt-3 text-xs text-text-muted border-t border-border">
        PF médio e playoffs aparecem em telas maiores e no perfil de cada manager.
      </p>
      <p className="px-4 py-3 text-xs text-text-muted sm:border-t sm:border-border">
        Recorde, Win% e Avg PF (média de PF por temporada) consideram a temporada regular (2016+).
        Playoffs: apenas dados do Sleeper (2022+), sem jogos de colocação (3º, 5º, 7º lugar...).
        Títulos incluem 2014 e 2015. Dados manuais anteriores a 2022 podem conter imprecisões (ex.: 2019).
      </p>
    </div>
  );
}
