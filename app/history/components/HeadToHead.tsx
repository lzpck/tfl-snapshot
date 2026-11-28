'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import { ChevronDownIcon } from '@heroicons/react/20/solid';
import { HistoricalMatch, MatchUser } from '../types';

interface HeadToHeadProps {
  matches: HistoricalMatch[];
}

export function HeadToHead({ matches }: HeadToHeadProps) {
  const [userAId, setUserAId] = useState<string>('');
  const [userBId, setUserBId] = useState<string>('');

  // Extrair usuários únicos de todas as partidas
  const users = useMemo(() => {
    const userMap = new Map<string, MatchUser>();
    
    matches.forEach(match => {
      // Priorizar avatares e nomes mais recentes se possível
      // Mas por simplificação, pegamos o primeiro que aparecer ou sobrescrevemos
      if (!userMap.has(match.userA.userId)) {
        userMap.set(match.userA.userId, match.userA);
      } else if (match.userA.avatar && !userMap.get(match.userA.userId)?.avatar) {
          // Atualizar se tiver avatar e o anterior não
          userMap.set(match.userA.userId, match.userA);
      }
      
      if (!userMap.has(match.userB.userId)) {
        userMap.set(match.userB.userId, match.userB);
      } else if (match.userB.avatar && !userMap.get(match.userB.userId)?.avatar) {
          userMap.set(match.userB.userId, match.userB);
      }
    });
    
    return Array.from(userMap.values()).sort((a, b) => 
      a.displayName.localeCompare(b.displayName)
    );
  }, [matches]);

  const h2hStats = useMemo(() => {
    if (!userAId || !userBId) return null;

    const relevantMatches = matches.filter(m => 
      (m.userA.userId === userAId && m.userB.userId === userBId) ||
      (m.userA.userId === userBId && m.userB.userId === userAId)
    );

    const stats = {
      winsA: 0,
      winsB: 0,
      pointsA: 0,
      pointsB: 0,
      matches: [] as HistoricalMatch[],
    };

    // Ordenar partidas cronologicamente inversa (mais recente primeiro)
    const sortedMatches = [...relevantMatches].sort((a, b) => {
      if (a.season !== b.season) return parseInt(b.season) - parseInt(a.season);
      return b.week - a.week;
    });

    sortedMatches.forEach(match => {
      const isAHome = match.userA.userId === userAId;
      const scoreA = isAHome ? match.userA.score : match.userB.score;
      const scoreB = isAHome ? match.userB.score : match.userA.score;

      stats.pointsA += scoreA;
      stats.pointsB += scoreB;

      if (scoreA > scoreB) stats.winsA++;
      else if (scoreB > scoreA) stats.winsB++;
      // Empates ignorados na contagem de vitórias, mas incluídos no histórico
    });

    stats.matches = sortedMatches;
    return stats;
  }, [matches, userAId, userBId]);

  const selectedUserA = users.find(u => u.userId === userAId);
  const selectedUserB = users.find(u => u.userId === userBId);

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in duration-500">
      
      {/* Selectors Area */}
      <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-center gap-6">
          
          {/* User A Selector */}
          <div className="w-full md:w-1/2">
            <label htmlFor="h2h-a" className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
              Time A
            </label>
            <div className="relative">
              <select
                id="h2h-a"
                value={userAId}
                onChange={(e) => setUserAId(e.target.value)}
                className="w-full appearance-none bg-surface-hover border border-border text-text rounded-lg pl-4 pr-10 py-3 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
              >
                <option value="">Selecione um time...</option>
                {users.filter(u => u.userId !== userBId).map(user => (
                  <option key={user.userId} value={user.userId}>
                    {user.displayName}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-text-muted">
                <ChevronDownIcon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          </div>
          {/* Trocar A e B */}
          <button type="button" aria-label="Trocar Time A e Time B" onClick={() => { setUserAId(userBId); setUserBId(userAId); }} className="flex-shrink-0 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface-hover transition-colors hover:bg-border z-10 -my-3 md:my-0">
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-text-muted">
                <path d="M14.5 17.5L3 6V3h3l11.5 11.5" />
                <path d="m13 19 6-6" />
                <path d="M16 16 4 4" />
                <path d="M21 21l-5.5-5.5" />
                <path d="m21 3-9 9" />
                <path d="M3 21v-3l9-9" />
             </svg>
          </button>

          {/* User B Selector */}
          <div className="w-full md:w-1/2">
             <label htmlFor="h2h-b" className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-2 text-right md:text-left">
              Time B
            </label>
             <div className="relative">
              <select
                id="h2h-b"
                value={userBId}
                onChange={(e) => setUserBId(e.target.value)}
                className="w-full appearance-none bg-surface-hover border border-border text-text rounded-lg pl-4 pr-10 py-3 focus:outline-none focus:ring-2 focus:ring-danger focus:border-transparent transition-all"
              >
                <option value="">Selecione um time...</option>
                {users.filter(u => u.userId !== userAId).map(user => (
                  <option key={user.userId} value={user.userId}>
                    {user.displayName}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-text-muted">
                <ChevronDownIcon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          </div>

        </div>
      </div>

      {h2hStats && selectedUserA && selectedUserB ? (
        <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
          
          {/* Main Visual Comparison */}
          <div className="p-5 sm:p-8 md:p-12 relative overflow-hidden">
            
            <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-8 relative z-10">
              
              {/* Team A */}
              <div className="flex flex-col items-center text-center w-full md:w-1/3">
                <div className="relative mb-4 group">
                  <div className="relative h-20 w-20 md:h-32 md:w-32 rounded-full border-4 border-border overflow-hidden bg-surface-hover shadow-xl">
                     {selectedUserA.avatar ? (
                        <Image 
                          src={selectedUserA.avatar} 
                          alt={selectedUserA.displayName}
                          fill
                          className="object-cover"
                        />
                     ) : (
                        <div className="w-full h-full flex items-center justify-center bg-surface-hover text-3xl font-bold text-text-muted">
                           {selectedUserA.displayName.charAt(0)}
                        </div>
                     )}
                  </div>
                  {h2hStats.winsA > h2hStats.winsB && (
                     <div className="absolute -top-2 -right-2 bg-gold text-surface text-xs font-bold px-2 py-1 rounded-full shadow-lg border border-gold">
                        VENCEU
                     </div>
                  )}
                </div>
                <h2 className="text-xl font-bold text-text mb-1">{selectedUserA.displayName}</h2>
                <div className="flex items-baseline gap-1">
                   <span className="text-4xl md:text-5xl font-black text-accent-text">{h2hStats.winsA}</span>
                   <span className="text-xs font-bold text-accent-text uppercase tracking-widest">Vitórias</span>
                </div>
              </div>

              {/* VS */}
              <div className="flex flex-col items-center w-full md:w-1/5 my-4 md:my-0">
                 <div className="text-xs font-medium text-text-muted bg-surface-hover px-3 py-1 rounded-full mt-2">
                    {h2hStats.matches.length} {h2hStats.matches.length === 1 ? 'jogo' : 'jogos'}
                 </div>
              </div>

              {/* Team B */}
              <div className="flex flex-col items-center text-center w-full md:w-1/3 text-text">
                 <div className="relative mb-4 group">
                  <div className="relative h-20 w-20 md:h-32 md:w-32 rounded-full border-4 border-border overflow-hidden bg-surface-hover shadow-xl">
                     {selectedUserB.avatar ? (
                        <Image 
                          src={selectedUserB.avatar} 
                          alt={selectedUserB.displayName}
                          fill
                          className="object-cover"
                        />
                     ) : (
                        <div className="w-full h-full flex items-center justify-center bg-surface-hover text-3xl font-bold text-text-muted">
                           {selectedUserB.displayName.charAt(0)}
                        </div>
                     )}
                  </div>
                  {h2hStats.winsB > h2hStats.winsA && (
                     <div className="absolute -top-2 -right-2 bg-gold text-surface text-xs font-bold px-2 py-1 rounded-full shadow-lg border border-gold">
                        VENCEU
                     </div>
                  )}
                </div>
                <h2 className="text-xl font-bold text-text mb-1">{selectedUserB.displayName}</h2>
                <div className="flex items-baseline gap-1">
                   <span className="text-4xl md:text-5xl font-black text-danger">{h2hStats.winsB}</span>
                   <span className="text-xs font-bold text-danger uppercase tracking-widest">Vitórias</span>
                </div>
              </div>

            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 border-t border-border bg-surface divide-x divide-border">
             <div className="p-6 text-center">
                <div className="text-xs font-medium text-text-muted uppercase tracking-widest mb-1">Pontos de {selectedUserA.displayName}</div>
                <div className="text-2xl font-bold text-text tracking-tight">{h2hStats.pointsA.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</div>
             </div>
             <div className="p-6 text-center">
                <div className="text-xs font-medium text-text-muted uppercase tracking-widest mb-1">Pontos de {selectedUserB.displayName}</div>
                <div className="text-2xl font-bold text-text tracking-tight">{h2hStats.pointsB.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</div>
             </div>
          </div>

          {/* Match History */}
          <div className="border-t border-border bg-surface">
             <div className="px-6 py-4 border-b border-border flex justify-between items-center bg-surface-hover/50">
                <h3 className="text-xs font-bold text-text-muted uppercase tracking-widest">Histórico de Partidas</h3>
                <span className="text-xs text-text-muted">{h2hStats.matches.length} {h2hStats.matches.length === 1 ? 'jogo' : 'jogos'}</span>
             </div>
             
             <div className="divide-y divide-border max-h-96 overflow-y-auto custom-scrollbar">
                {h2hStats.matches.length > 0 ? (
                   h2hStats.matches.map((match) => {
                      const isAHome = match.userA.userId === userAId;
                      // Obter scores corretos baseado na seleção
                      const scoreA = isAHome ? match.userA.score : match.userB.score;
                      const scoreB = isAHome ? match.userB.score : match.userA.score;
                      
                      const isWinA = scoreA > scoreB;
                      const isWinB = scoreB > scoreA;

                      return (
                        <div key={`${match.season}-${match.week}-${match.userA.userId}-${match.userB.userId}`} className="px-6 py-4 flex flex-col sm:flex-row items-center justify-between hover:bg-surface-hover/50 transition-colors group">
                           
                           <div className="flex flex-col mb-2 sm:mb-0 w-full sm:w-auto text-center sm:text-left">
                              <span className="text-sm font-bold text-text">{match.season}</span>
                              <span className="text-xs text-text-muted">Semana {match.week}</span>
                           </div>

                           <div className="flex items-center gap-6 w-full sm:w-auto justify-center">
                              <span className={`text-lg font-mono font-medium ${isWinA ? 'text-accent-text' : 'text-text-muted'}`}>
                                 {scoreA.toFixed(2)}
                              </span>
                              <span className="text-text-muted text-xs">•</span>
                              <span className={`text-lg font-mono font-medium ${isWinB ? 'text-danger' : 'text-text-muted'}`}>
                                 {scoreB.toFixed(2)}
                              </span>
                           </div>
                           
                           <div className="w-full sm:w-20 text-center sm:text-right">
                              {isWinA ? (
                                <span className="text-xs font-bold bg-accent/10 text-accent-text px-2 py-1 rounded">Venceu</span>
                              ) : isWinB ? (
                                <span className="text-xs font-bold bg-danger/10 text-danger px-2 py-1 rounded">Venceu</span>
                              ) : null}
                           </div>
                        </div>
                      );
                   })
                ) : (
                   <div className="p-8 text-center text-text-muted text-sm">
                      Nenhuma partida encontrada entre esses dois times na temporada regular.
                   </div>
                )}
             </div>
          </div>
          
          <div className="p-4 bg-surface-hover/50 text-center border-t border-border">
             <p className="text-xs text-text-muted italic">
               * Estatísticas baseadas exclusivamente em jogos da Temporada Regular. Playoffs e Consolation não são contabilizados.
             </p>
          </div>

        </div>
      ) : (
        <div className="bg-surface border border-border border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center">
           <div className="w-16 h-16 bg-surface-hover rounded-full flex items-center justify-center mb-4 text-text-muted">
               <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
               </svg>
           </div>
           <h2 className="text-lg font-bold text-text mb-2">Selecione dois times</h2>
           <p className="text-text-muted max-w-sm">
             Escolha dois times acima para ver o histórico completo de confrontos e rivalidade.
           </p>
        </div>
      )}
    </div>
  );
}
