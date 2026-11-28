'use client';

import { useState, useMemo } from 'react';
import { SeasonData } from '../types';
import { ChevronDownIcon, TrophyIcon } from '@heroicons/react/24/solid';
import { UserCircleIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';

interface AnnualStandingsProps {
  seasons: SeasonData[];
}

export function AnnualStandings({ seasons }: AnnualStandingsProps) {
  // Sort years desc just in case
  const sortedSeasons = useMemo(() => [...seasons].sort((a, b) => parseInt(b.year) - parseInt(a.year)), [seasons]);
  
  const [selectedYear, setSelectedYear] = useState<string>(sortedSeasons.length > 0 ? sortedSeasons[0].year : '');

  const activeSeason = useMemo(() => sortedSeasons.find(s => s.year === selectedYear), [sortedSeasons, selectedYear]);

  if (!activeSeason) return <div className="p-8 text-center text-text-muted">Nenhum dado disponível</div>;

  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
      {/* Header with Filter */}
      <div className="px-1 sm:px-6 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 sm:gap-3">
           <div className="bg-gold/10 p-2 rounded-lg border border-gold/30">
             <TrophyIcon className="w-5 h-5 text-gold" />
           </div>
           <div>
             <h2 className="font-bold text-text leading-tight">Classificação</h2>
             <p className="text-xs text-text-muted">Histórico anual detalhado</p>
           </div>
        </div>

        <div className="relative group">
           <select 
              aria-label="Temporada"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="appearance-none bg-surface-hover text-text pl-4 pr-10 py-2 rounded-lg border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer hover:bg-border"
           >
             {sortedSeasons.map(s => (
               <option key={s.year} value={s.year}>Temporada {s.year}</option>
             ))}
           </select>
           <ChevronDownIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none group-hover:text-text" />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-left">
           <caption className="sr-only">Classificação da temporada {activeSeason.year}</caption>
           <thead className="bg-surface-hover/50 text-text-muted text-xs uppercase tracking-wider font-semibold border-b border-border">
             <tr>
               <th scope="col" className="px-1 sm:px-6 py-3 text-center w-8 sm:w-16">Pos</th>
               <th scope="col" className="px-1 sm:px-6 py-3">Time</th>
               <th scope="col" title="Vitórias" className="px-1 sm:px-4 py-3 text-center">V</th>
               <th scope="col" title="Derrotas" className="px-1 sm:px-4 py-3 text-center">D</th>
               <th scope="col" title="Empates" className="hidden sm:table-cell px-1 sm:px-4 py-3 text-center">E</th>
               <th scope="col" title="Aproveitamento" className="px-1 sm:px-4 py-3 text-center text-success">Aprov.</th>
               <th scope="col" title="Pontos feitos" className="px-1 sm:px-6 py-3 text-right">PF</th>
               <th scope="col" title="Pontos sofridos" className="hidden sm:table-cell px-1 sm:px-6 py-3 text-right">PA</th>
             </tr>
           </thead>
           <tbody className="divide-y divide-border">
             {activeSeason.standings.map((team, index) => {
               const isChampion = activeSeason.champion?.rosterId === team.rosterId;
               
               const rank = index + 1;
               const totalGames = team.wins + team.losses + team.ties;
               const pct = totalGames > 0 ? Math.round(((team.wins + (team.ties * 0.5)) / totalGames) * 100) : 0;
               
               // Highlighting
               let rowClass = "hover:bg-surface-hover/50 transition-colors group";
               let posClass = "text-text-muted font-medium";
               let nameClass = "text-text font-medium group-hover:text-text";
               
               if (rank === 1) {
                  posClass = "text-gold font-bold bg-gold/10 rounded w-6 h-6 flex items-center justify-center mx-auto";
               } else if (rank === 2) {
                  posClass = "text-silver font-bold bg-silver/10 rounded w-6 h-6 flex items-center justify-center mx-auto";
               } else if (rank === 3) {
                  posClass = "text-bronze font-bold bg-bronze/10 rounded w-6 h-6 flex items-center justify-center mx-auto";
               }

               if (isChampion) {
                 rowClass += " bg-gold/5 hover:bg-gold/10";
                 nameClass = "text-gold font-bold";
               }

               return (
                 <tr key={team.rosterId ?? index} className={rowClass}>
                   <td className="px-1 sm:px-6 py-4 text-center">
                     <span className={posClass}>{rank}</span>
                   </td>
                   <td className="px-1 sm:px-6 py-4">
                     <div className="flex items-center gap-3">
                        <div className="relative hidden sm:block">
                           {team.avatar ? (
                             <Image 
                               src={team.avatar} 
                               alt={team.displayName} 
                               width={32} 
                               height={32} 
                               className="w-8 h-8 rounded-full border border-border object-cover"
                             />
                           ) : (
                             <div className="w-8 h-8 rounded-full bg-surface-hover flex items-center justify-center border border-border">
                               <UserCircleIcon className="w-5 h-5 text-text-muted" />
                             </div>
                           )}
                           {isChampion && (
                             <div className="absolute -top-1 -right-1">
                               <TrophyIcon className="w-3 h-3 text-gold drop-shadow-sm" />
                             </div>
                           )}
                        </div>
                        <div className="flex flex-col">
                           <span className={nameClass}>{team.displayName}</span>
                           {isChampion && <span className="text-xs font-bold text-gold uppercase tracking-wider leading-none">Campeão</span>}
                        </div>
                     </div>
                   </td>
                   <td className="px-1 sm:px-4 py-4 text-center text-text font-medium">{team.wins}</td>
                   <td className="px-1 sm:px-4 py-4 text-center text-text-muted">{team.losses}</td>
                   <td className="hidden sm:table-cell px-1 sm:px-4 py-4 text-center text-text-muted">{team.ties || '-'}</td>
                   <td className="px-1 sm:px-4 py-4 text-center font-bold text-success">{pct}%</td>
                   <td className="px-1 sm:px-6 py-4 text-right text-text font-mono tracking-tight">{team.pointsFor.toFixed(1)}</td>
                   <td className="hidden sm:table-cell px-1 sm:px-6 py-4 text-right text-text-muted font-mono tracking-tight text-xs">{team.pointsAgainst.toFixed(1)}</td>
                 </tr>
               );
             })}
           </tbody>
        </table>
      </div>
      <p className="sm:hidden px-4 py-3 text-xs text-text-muted border-t border-border">
        Empates (E) e pontos sofridos (PA) aparecem em telas maiores.
      </p>
    </div>
  );
}
