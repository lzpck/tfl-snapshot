'use client';

import { SleeperDraft, SleeperTradedPick, Team, SleeperBracketMatch } from '@/lib/sleeper';
import Image from 'next/image';
import { useMemo } from 'react';
import { computeDraftOrder, type Phase } from '@/lib/draftOrder';

const PHASE_LABEL: Partial<Record<Phase, string>> = {
  alive: 'Em disputa nos playoffs',
  qf: 'Eliminado nas quartas',
  sf: 'Eliminado na semifinal',
  runnerUp: 'Vice-campeão',
  champion: 'Campeão',
};

const pick = (n: number) => `1.${String(n).padStart(2, '0')}`;

interface DraftOrderListProps {
  draft: SleeperDraft;
  tradedPicks: SleeperTradedPick[];
  teams: Team[];
  winnersBracket: SleeperBracketMatch[];
}

export function DraftOrderList({ draft, tradedPicks, teams, winnersBracket }: DraftOrderListProps) {
  // Se o draft já começou, a API define a ordem; antes disso calculamos pela campanha + playoffs.
  const slots = useMemo(() => {
    if (draft.status === 'drafting' && draft.draft_order) {
      const orderMap = draft.draft_order;
      return [...teams]
        .sort((a, b) => (orderMap[a.ownerId] ?? 999) - (orderMap[b.ownerId] ?? 999))
        .map((team, i) => ({ team, phase: undefined, first: i + 1, last: i + 1 }));
    }
    return computeDraftOrder(teams, winnersBracket);
  }, [teams, draft.draft_order, draft.status, winnersBracket]);

  // Create lookup map for teams
  const teamMap = useMemo(() => {
    return teams.reduce((acc, team) => {
      acc[team.rosterId] = team;
      return acc;
    }, {} as Record<number, Team>);
  }, [teams]);

  // Function to find current owner of Round 1 pick for a given slot
  const getRound1Owner = (originalRosterId: number) => {
    const trade = tradedPicks.find(p => p.round === 1 && p.roster_id === originalRosterId);
    if (trade) {
      return teamMap[trade.owner_id] || teamMap[originalRosterId];
    }
    return teamMap[originalRosterId];
  };

  return (
    <div className="bg-surface rounded-xl shadow-sm overflow-hidden max-w-4xl mx-auto border border-border">
      <div className="p-4 border-b border-border bg-surface-hover/50">
        <h2 className="text-xl font-bold text-text text-center">
            {draft.season} Draft Order (Round 1)
        </h2>
        <p className="text-xs text-text-muted text-center mt-1">Baseado na campanha de {Number(draft.season) - 1} · atualiza conforme os playoffs avançam</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface-hover text-xs uppercase text-text-muted font-bold border-b border-border">
            <tr>
              <th className="px-4 py-3 text-center w-16">Pick</th>
              <th className="px-4 py-3">Team</th>
              <th className="px-4 py-3 text-center">Record</th>
              <th className="px-4 py-3 text-center hidden sm:table-cell">PF</th>
               <th className="px-4 py-3 text-center hidden sm:table-cell">MaxPF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {slots.map(({ team: originalTeam, phase, first, last }) => {
               const label = phase && PHASE_LABEL[phase];
               const currentOwner = getRound1Owner(originalTeam.rosterId);
               const isTraded = currentOwner && currentOwner.rosterId !== originalTeam.rosterId;
               
               if (!currentOwner) return null; 

               return (
                 <tr key={originalTeam.rosterId} className="hover:bg-surface-hover transition-colors">
                   <td className="px-4 py-3 text-center font-bold text-text-muted">
                      {first === last ? pick(first) : `${pick(first)}–${pick(last)}`}
                   </td>
                   <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                         <div className="w-10 h-10 relative flex-shrink-0">
                            <div className={`w-10 h-10 rounded-full overflow-hidden relative border-2 ${isTraded ? 'border-amber-500' : 'border-border'}`}>
                                {currentOwner.avatarUrl ? (
                                    <Image src={currentOwner.avatarUrl} alt={currentOwner.displayName} fill className="object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-surface-hover flex items-center justify-center font-bold text-text-muted text-xs">
                                        {currentOwner.displayName.substring(0,2)}
                                    </div>
                                )}
                            </div>
                         </div>
                         
                         <div className="flex flex-col">
                            <span className="font-semibold text-text text-base">
                               {currentOwner.displayName}
                            </span>
                            {label && <span className="text-xs text-text-muted">{label}</span>}
                            {isTraded && (
                                <span className="text-xs text-amber-500 font-medium flex items-center gap-1">
                                   via {originalTeam.displayName}
                                </span>
                            )}
                         </div>
                      </div>
                   </td>
                   
                   <td className="px-4 py-3 text-center">
                      <div className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-surface-hover font-mono font-medium text-text">
                         {originalTeam.wins}-{originalTeam.losses}{originalTeam.ties > 0 ? `-${originalTeam.ties}` : ''}
                      </div>
                   </td>
                   
                   <td className="px-4 py-3 text-center text-text-muted hidden sm:table-cell font-mono text-xs">
                      {originalTeam.pointsFor.toFixed(2)}
                   </td>

                   <td className="px-4 py-3 text-center text-text-muted hidden sm:table-cell font-mono text-xs">
                       {originalTeam.ppts?.toFixed(2) || '-'}
                   </td>
                 </tr>
               );
            })}
          </tbody>
        </table>
      </div>
      
      <div className="bg-surface-hover/30 px-4 py-3 text-xs text-text-muted text-center border-t border-border">
         * Ordem: Recorde (fora dos playoffs) &rarr; Eliminados QF &rarr; Eliminados Semi &rarr; Finais. Desempate nos playoffs: Max PF.
      </div>
    </div>
  );
}
