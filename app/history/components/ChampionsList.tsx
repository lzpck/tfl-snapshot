'use client';

import { useState, useMemo } from 'react';
import { SeasonData, HistoricalMatch } from '../types';
import { buildTrivia } from '@/lib/leagueTrivia';
import { ChevronDownIcon, TrophyIcon } from '@heroicons/react/24/solid';
import { UserCircleIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';

interface ChampionsListProps {
  seasons: SeasonData[];
  matches?: HistoricalMatch[];
}

export function ChampionsList({ seasons, matches = [] }: ChampionsListProps) {
  const trivia = useMemo(() => buildTrivia(seasons, matches), [seasons, matches]);
  const [expandedYear, setExpandedYear] = useState<string | null>(seasons.length > 0 ? seasons[0].year : null);

  const toggleYear = (year: string) => {
    if (expandedYear === year) {
      setExpandedYear(null);
    } else {
      setExpandedYear(year);
    }
  };

  return (
    <div className="space-y-4">
      {trivia.length > 0 && (
        <section aria-labelledby="recordes" className="mb-8">
          <h2 id="recordes" className="mb-3 text-lg font-bold text-text">Livro de recordes</h2>
          <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
            {trivia.map(t => (
              <div key={t.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4 sm:px-6">
                <dt className="text-sm font-semibold text-gold">{t.label}</dt>
                <dd className="text-sm text-text">{t.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {seasons.map((season) => {
        const isExpanded = expandedYear === season.year;
        const champion = season.champion;
        const runnerUp = season.runnerUp;
        
        if (!champion) return null;

        // Stats calculation
        const totalGames = champion.wins + champion.losses + champion.ties;
        const winPct = totalGames > 0 ? Math.round(((champion.wins + champion.ties * 0.5) / totalGames) * 100) : 0;
        
        // Runner up stats for comparison
        const runnerUpPoints = runnerUp?.pointsFor || 0;
        const championPoints = champion.pointsFor || 0;
        const maxPoints = Math.max(championPoints, runnerUpPoints) * 1.1; // 10% buffer
        const champBarWidth = maxPoints > 0 ? (championPoints / maxPoints) * 100 : 0;
        const runnerUpBarWidth = maxPoints > 0 ? (runnerUpPoints / maxPoints) * 100 : 0;
        const pointDiff = championPoints - runnerUpPoints;

        return (
          <div 
            key={season.year}
            className={`
              w-full bg-surface border transition-all duration-300 overflow-hidden relative
              ${isExpanded ? 'rounded-xl border-gold/40' : 'rounded-lg border-border hover:border-border'}
            `}
          >
            {/* Header / Summary View */}
            <h2 className="m-0">
            <button
              type="button"
              aria-expanded={isExpanded}
              aria-controls={`season-${season.year}`}
              onClick={() => toggleYear(season.year)}
              className={`
                w-full text-left px-4 sm:px-6 py-5 flex items-center select-none
                ${isExpanded ? 'border-b border-border bg-surface' : 'bg-surface hover:bg-surface-hover/50'}
              `}
            >
              {/* Year */}
              <div className={`text-2xl sm:text-3xl font-bold tracking-tight mr-4 sm:mr-8 ${isExpanded ? 'text-gold' : 'text-text-muted'}`}>
                {season.year}
              </div>

              {/* Champion Mini Info */}
              <div className="flex items-center flex-1 min-w-0">
                <div className="relative mr-4">
                   {champion.avatar ? (
                      <Image 
                        src={champion.avatar} 
                        alt="" 
                        width={48} 
                        height={48} 
                        className="w-10 h-10 rounded-full border-2 border-border object-cover"
                      />
                   ) : (
                      <div className="w-10 h-10 rounded-full bg-surface-hover border-2 border-border flex items-center justify-center">
                        <UserCircleIcon className="w-6 h-6 text-text-muted" />
                      </div>
                   )}
                   <div className="absolute -bottom-1 -right-1 bg-gold p-0.5 rounded-full border-2 border-surface">
                     <TrophyIcon className="w-3 h-3 text-surface" />
                   </div>
                </div>
                <div>
                  <span className={`block truncate font-bold text-lg leading-tight ${isExpanded ? 'text-gold' : 'text-text'}`}>
                    {champion.displayName}
                  </span>
                  <div className="text-sm text-text-muted flex items-center gap-2">
                     <span className="font-medium">{champion.wins} Vitórias</span>
                     <span className="w-1 h-1 bg-text-muted rounded-full"></span>
                     <span>{champion.pointsFor?.toFixed(0) || 0} pts</span>
                     {champion.wins < champion.losses && (
                       <>
                         <span className="w-1 h-1 bg-text-muted rounded-full"></span>
                         <span className="text-gold font-medium">campanha negativa</span>
                       </>
                     )}
                  </div>
                </div>
              </div>

              {/* Chevron */}
              <ChevronDownIcon 
                className={`w-5 h-5 text-text-muted transition-transform duration-300 ${isExpanded ? 'rotate-180 text-gold' : ''}`} 
              />
            </button>
            </h2>

            {/* Expanded Content */}
            {isExpanded && (
              <div id={`season-${season.year}`} className="p-4 sm:p-6 bg-surface motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 duration-300">
                <div className="mb-4 flex items-center gap-3">
                   <div className="px-3 py-1 bg-gold/10 border border-gold/30 rounded-full flex items-center gap-1.5">
                     <TrophyIcon className="w-3.5 h-3.5 text-gold" />
                     <span className="text-xs font-bold text-gold uppercase tracking-wide">
                        {season.year} Campeão
                     </span>
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Column: Stats Box */}
                  <div className="relative rounded-xl border border-border bg-surface-hover/50 p-6 overflow-hidden">

                    <div className="relative z-10">
                      <h3 className="flex items-center gap-2 text-xs font-bold text-text-muted uppercase tracking-wider mb-6">
                         <TrophyIcon className="w-4 h-4 text-gold" />
                         Estatísticas do Título
                      </h3>

                      <div className="grid grid-cols-2 gap-y-6 gap-x-4">
                         <div>
                           <p className="text-xs uppercase tracking-wider text-text-muted font-bold mb-1">Recorde (Reg.)</p>
                           <p className="text-2xl font-bold text-text tracking-tight">{champion.wins}-{champion.losses}</p>
                         </div>
                         <div>
                           <p className="text-xs uppercase tracking-wider text-text-muted font-bold mb-1">Pontos Totais</p>
                           <p className="text-2xl font-bold text-gold tracking-tight">{champion.pointsFor?.toFixed(1)}</p>
                         </div>
                         <div>
                           <p className="text-xs uppercase tracking-wider text-text-muted font-bold mb-1">Classificação</p>
                           <p className="text-2xl font-bold text-text tracking-tight">#{champion.seed || '-'}</p>
                         </div>
                         <div>
                           <p className="text-xs uppercase tracking-wider text-text-muted font-bold mb-1">Aproveitamento</p>
                           <p className="text-2xl font-bold text-text tracking-tight">{winPct}%</p>
                         </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Runner Up & Comparison */}
                  {runnerUp && (
                    <div className="rounded-xl border border-border bg-surface-hover/50 p-6">
                      <h3 className="flex items-center gap-2 text-xs font-bold text-text-muted uppercase tracking-wider mb-6">
                         <div className="w-4 h-4 rounded-full border border-text-muted flex items-center justify-center text-xs text-text-muted">2</div>
                         Vice-Campeão
                      </h3>

                      <div className="flex items-center gap-4 mb-6">
                         {runnerUp.avatar ? (
                            <Image 
                              src={runnerUp.avatar} 
                              alt={runnerUp.displayName} 
                              width={48} 
                              height={48} 
                              className="w-12 h-12 rounded-full border-2 border-border grayscale opacity-80"
                            />
                         ) : (
                            <div className="w-12 h-12 rounded-full bg-surface-hover flex items-center justify-center">
                               <UserCircleIcon className="w-8 h-8 text-text-muted" />
                            </div>
                         )}
                         <div>
                            <p className="font-bold text-text">{runnerUp.displayName}</p>
                            <p className="text-xs font-mono text-text-muted bg-surface-hover px-1.5 py-0.5 rounded inline-block mt-1">
                               {runnerUp.wins}-{runnerUp.losses} • {runnerUp.pointsFor?.toFixed(1)} PTS
                            </p>
                         </div>
                      </div>

                      <div className="mt-auto">
                        <div className="flex items-center justify-between text-xs uppercase tracking-wider font-bold text-text-muted mb-2">
                           <span>Comparativo de Pontos</span>
                           <span className={pointDiff >= 0 ? 'text-gold' : 'text-text-muted'}>
                              {pointDiff > 0 ? '+' : ''}{pointDiff.toFixed(1)}
                           </span>
                        </div>
                        
                        <div className="space-y-2">
                           {/* Champion Bar */}
                           <div className="h-1.5 w-full bg-surface-hover rounded-full overflow-hidden">
                              <div className="h-full bg-gold" style={{ width: `${champBarWidth}%` }}></div>
                           </div>
                           {/* Runner Up Bar */}
                           <div className="h-1.5 w-full bg-surface-hover rounded-full overflow-hidden">
                              <div className="h-full bg-text-muted" style={{ width: `${runnerUpBarWidth}%` }}></div>
                           </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
