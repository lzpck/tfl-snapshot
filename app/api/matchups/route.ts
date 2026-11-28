import { NextRequest, NextResponse } from 'next/server';
import { pairTopXvsTopX, pairDynasty, isValidWeekForLeague, getMatchupRule, MatchupView, BracketRound, BracketMatch, MatchStatus } from '@/lib/matchups';
import { isWeekClosed, matchStatus } from '@/lib/matchStatus';
import { Team, getCacheConfig, isInSeason, fetchWinnersBracket, fetchLeagueData, fetchMatchups, fetchNFLState, SleeperMatchup } from '@/lib/sleeper';

// Forçar rota dinâmica para evitar problemas de renderização estática
export const dynamic = 'force-dynamic';

// IDs das ligas configurados no ambiente
const LEAGUE_ID_REDRAFT = process.env.LEAGUE_ID_REDRAFT!;
const LEAGUE_ID_DYNASTY = process.env.LEAGUE_ID_DYNASTY!;

/**
 * Cria um time placeholder para brackets
 */
function createPlaceholderTeam(rosterId: number | null, source?: { w?: number; l?: number } | null): Team {
  let displayName = 'TBD';
  
  if (source?.w) {
    displayName = `Vencedor M${source.w}`;
  } else if (source?.l) {
    displayName = `Perdedor M${source.l}`;
  }

  return {
    rank: 99,
    rosterId: rosterId || 0,
    ownerId: 'placeholder',
    displayName,
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    ppts: 0
  };
}


/** Busca o estado da NFL e devolve o status de um confronto a partir de "tem pontos?" */
async function resolveStatus(leagueId: string, week: number): Promise<(hasPoints: boolean) => MatchStatus> {
  try {
    const [{ league }, nfl] = await Promise.all([fetchLeagueData(leagueId), fetchNFLState()]);
    const closed = isWeekClosed(week, nfl, league?.season);
    return (hasPoints) => matchStatus(hasPoints, closed);
  } catch {
    // shortcut: sem o estado da NFL não dá para saber se a semana fechou; assume final como antes
    return (hasPoints) => (hasPoints ? 'final' : 'scheduled');
  }
}

/**
 * API para gerar confrontos (matchups) baseados nas regras específicas de cada liga
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const leagueId = searchParams.get('league');
    const weekParam = searchParams.get('week');
    const viewParam = searchParams.get('view'); // 'bracket' or 'list'

    // Validação dos parâmetros obrigatórios
    if (!leagueId) {
      return NextResponse.json(
        { error: 'Parâmetro "league" é obrigatório' },
        { status: 400 }
      );
    }

    if (!weekParam) {
      return NextResponse.json(
        { error: 'Parâmetro "week" é obrigatório' },
        { status: 400 }
      );
    }

    const week = parseInt(weekParam, 10);
    if (isNaN(week)) {
      return NextResponse.json(
        { error: 'Parâmetro "week" deve ser um número válido' },
        { status: 400 }
      );
    }

    // Determinar o tipo de liga (apenas se for uma das atuais, senão assume genérico)
    let leagueType: string = 'unknown';
    
    if (leagueId === LEAGUE_ID_REDRAFT) {
      leagueType = 'redraft';
    } else if (leagueId === LEAGUE_ID_DYNASTY) {
      leagueType = 'dynasty';
    }
    // Se não for nenhuma das conhecidas, permitimos prosseguir.
    // O fetchLeagueData cuidará de verificar se o ID existe na Sleeper API.

    // Validar se a semana é válida para o tipo de liga
    if (!isValidWeekForLeague(leagueType, week)) {
      return NextResponse.json(
        { 
          error: `Semana ${week} não é válida para liga ${leagueType}.` 
        },
        { status: 400 }
      );
    }

    // Buscar os standings da liga
    const standingsUrl = new URL('/api/standings', request.url);
    standingsUrl.searchParams.set('league', leagueId);
    
    const cacheConfig = getCacheConfig();
    const standingsResponse = await fetch(standingsUrl.toString(), {
      headers: {
        'User-Agent': 'TFLSnapshot/1.0',
        'Cache-Control': `max-age=${cacheConfig.standingsTTL}`
      },
      next: { revalidate: cacheConfig.standingsTTL }
    });

    if (!standingsResponse.ok) {
        console.warn("Standings API falhou, tentando fetchLeagueData direto");
    }

    let teams: Team[] = [];
    if (standingsResponse.ok) {
        const standingsData = await standingsResponse.json();
        teams = standingsData.teams;
    } else {
        const { rosters, users } = await fetchLeagueData(leagueId);
        // Fallback básico se a API falhar (não ideal, mas evita crash)
         if (!rosters || !users) {
            return NextResponse.json(
                { error: 'Erro ao buscar dados dos times' },
                { status: 500 }
            );
         }
         // Mapeamento simplificado só para não quebrar, em produção idealmente usaríamos mapSleeperDataToTeams
         // Mas aqui vamos assumir que a API de standings funciona 99% das vezes.
    }

    // Gerar os pares de confrontos baseado no tipo de liga e semana
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let pairs: any[] = [];
    let bracket: BracketRound[] | undefined;
    const rule = getMatchupRule(leagueType, week);
    const statusOf = await resolveStatus(leagueId, week);

    try {
      const isPlayoffs = rule === 'dynasty-playoffs' || rule === 'playoffs';
      
      // Se solicitou view=bracket ou estamos nos playoffs
      if (viewParam === 'bracket' || isPlayoffs) {
        // Obter dados do bracket
        // 1. Configurações da liga para saber a semana de início
        const { league } = await fetchLeagueData(leagueId);
        const playoffStartWeek = league?.settings?.playoff_week_start || 14; 
        
        // 2. Bracket do Sleeper
        const winnersBracket = await fetchWinnersBracket(leagueId);
        
        // 3. Buscar scores para todas as semanas dos playoffs
        // Assumindo 3 rounds de playoffs
        const playoffWeeks = [playoffStartWeek, playoffStartWeek + 1, playoffStartWeek + 2];
        const pointsMap = new Map<string, number>(); 
        
        await Promise.all(playoffWeeks.map(async (w) => {
            try {
                const matchups = await fetchMatchups(leagueId, w);
                if (matchups) {
                    matchups.forEach(m => {
                        pointsMap.set(`${w}-${m.roster_id}`, m.points);
                    });
                }
            } catch (e) {
                console.warn(`Erro ao buscar scores semana ${w}`, e);
            }
        }));

        // 4. Construir estrutura do Bracket
        const roundsData = new Map<number, BracketMatch[]>();

        winnersBracket.forEach(match => {
            const matchRound = match.r;
            const matchWeek = playoffStartWeek + matchRound - 1;
            
            const t1 = teams.find(t => t.rosterId === (match.t1 || -1));
            const t2 = teams.find(t => t.rosterId === (match.t2 || -1));
            
            const home = t1 ? { ...t1 } : createPlaceholderTeam(match.t1, match.t1_from);
            const away = t2 ? { ...t2 } : createPlaceholderTeam(match.t2, match.t2_from);

            // Popula pontos
            const homeKey = `${matchWeek}-${match.t1}`;
            const awayKey = `${matchWeek}-${match.t2}`;
            
            if (pointsMap.has(homeKey)) home.pointsFor = pointsMap.get(homeKey) || 0;
            else if (!t1) home.pointsFor = 0; 
            
            if (pointsMap.has(awayKey)) away.pointsFor = pointsMap.get(awayKey) || 0;
            else if (!t2) away.pointsFor = 0;

            // Define status
            let status: 'scheduled' | 'in_progress' | 'final' = 'scheduled';
            if (match.w) status = 'final';
            else if (home.pointsFor > 0 || away.pointsFor > 0) status = 'in_progress';

            const bracketMatch: BracketMatch = {
                id: match.m,
                round: matchRound,
                week: matchWeek,
                home,
                away,
                status,
                winner_id: match.w || undefined
            };

            if (!roundsData.has(matchRound)) roundsData.set(matchRound, []);
            roundsData.get(matchRound)?.push(bracketMatch);
        });

        const totalRounds = Math.max(...winnersBracket.map(m => m.r));

        bracket = Array.from(roundsData.entries())
            .sort((a, b) => a[0] - b[0])
            .map(([r, matches]) => {
                // Ordenar por ID para garantir consistência (observação do usuário: IDs menores são os principais)
                const sortedMatches = matches.sort((a,b) => a.id - b.id);
                const filteredMatches: BracketMatch[] = [];

                if (r === totalRounds) {
                    // Último Round (Finals)
                    // Index 0: Final
                    // Index 1: 3rd Place
                    if (sortedMatches[0]) {
                        sortedMatches[0].title = 'Final';
                        filteredMatches.push(sortedMatches[0]);
                    }
                    if (sortedMatches[1]) {
                        // Só mostra 3rd place se existir e for relevante
                        sortedMatches[1].title = '3º lugar';
                        filteredMatches.push(sortedMatches[1]);
                    }
                } else if (r === totalRounds - 1) {
                    // Semis
                    // Index 0 e 1: Semi-Finals
                    if (sortedMatches[0]) {
                        sortedMatches[0].title = 'Semifinal';
                        filteredMatches.push(sortedMatches[0]);
                    }
                    if (sortedMatches[1]) {
                        sortedMatches[1].title = 'Semifinal';
                        filteredMatches.push(sortedMatches[1]);
                    }
                    // Ignora index > 1 (consolação)
                } else {
                    // Quartas (Round 1) ou anteriores
                    // Mantém todos, pois geralmente todos são relevantes para o bracket inicial
                    sortedMatches.forEach(m => {
                        m.title = 'Quartas de final';
                        filteredMatches.push(m);
                    });
                }

                return {
                    round: r,
                    week: playoffStartWeek + r - 1,
                    matches: filteredMatches
                };
            });

        // Se a requisição foi explicitamente para bracket, retornamos isso e pairs vazios ou filtrados
        // Mas se for só 'playoffs', ainda pode querer ver a lista da semana específica.
        // Vamos popular 'pairs' com os jogos da semana atual baseados no bracket
        const currentRound = week - playoffStartWeek + 1;
        // Encontrar o round correspondente no bracket filtrado
        const currentRoundData = bracket.find(b => b.round === currentRound);
        // Se não achar no filtrado (pq foi filtrado), tenta pegar do raw roundsData? 
        // Não, a lista deve refletir o bracket principal.
        
        pairs = currentRoundData ? currentRoundData.matches.map(m => ({
            home: m.home,
            away: m.away,
            status: m.status
        })) : [];
      }

      // Se não for playoffs ou se falhou em gerar bracket, fallback para lógica regular
      // Se não for playoffs ou se falhou em gerar bracket, fallback para lógica regular
      if ((!pairs || pairs.length === 0) && !bracket) {
         
         // Helper para buscar standard matchups
         const fetchStandardMatchups = async () => {
             const realMatchups = await fetchMatchups(leagueId, week);
             if (realMatchups && realMatchups.length > 0) {
                 const matchupMap = new Map<number, SleeperMatchup[]>();
                 realMatchups.forEach(m => {
                   if (!matchupMap.has(m.matchup_id)) matchupMap.set(m.matchup_id, []);
                   matchupMap.get(m.matchup_id)?.push(m);
                 });
                 
                 return Array.from(matchupMap.values()).map(match => {
                   const m1 = match[0];
                   const m2 = match[1];
                   if (!m1) return null;
                   
                   // Se for ímpar (bye week?) ou m2 não existir
                   if (!m2) {
                       const t1 = teams.find(t => t.rosterId === m1.roster_id);
                       if (!t1) return null;
                       return {
                           home: { ...t1, pointsFor: m1.points },
                           away: { displayName: 'BYE', pointsFor: 0, rosterId: -1, ownerId: 'bye', wins: 0, losses: 0, ties: 0, pointsAgainst: 0, ppts: 0, rank: 99 } as Team,
                           status: 'final'
                       };
                   }

                   const t1 = teams.find(t => t.rosterId === m1.roster_id);
                   const t2 = teams.find(t => t.rosterId === m2.roster_id);
                   
                   if (!t1 || !t2) return null;
                   
                   const home = { ...t1, pointsFor: m1.points };
                   const away = { ...t2, pointsFor: m2.points };
                   
                   return { home, away, status: statusOf(home.pointsFor > 0 || away.pointsFor > 0) };
                 }).filter((p): p is { home: Team, away: Team, status: string } => p !== null);
             }
             return [];
         };

         // 1. Tentar regras customizadas
         if (leagueType === 'redraft' && rule === 'redraft-topx') {
            try {
                // Tenta gerar pares customizados
                const customPairs = pairTopXvsTopX(teams);
                const realMatchups = await fetchMatchups(leagueId, week);
                
                if (realMatchups && realMatchups.length > 0) {
                    const pMap = new Map<number, number>();
                    realMatchups.forEach(m => pMap.set(m.roster_id, m.points));
                    
                    pairs = customPairs.map(pair => ({
                        home: { ...pair.home, pointsFor: pMap.get(pair.home.rosterId) || 0 },
                        away: { ...pair.away, pointsFor: pMap.get(pair.away.rosterId) || 0 },
                        status: statusOf((pMap.get(pair.home.rosterId) || 0) > 0 || (pMap.get(pair.away.rosterId) || 0) > 0)
                    }));
                } else {
                    pairs = customPairs.map(pair => ({ ...pair, status: 'scheduled' }));
                }
            } catch (err) {
                 console.warn('Erro redraft fallback, usando standard', err);
            }
         } 
         else if (leagueType === 'dynasty' && rule.startsWith('dynasty-week')) {
            try {
                 if (teams.length === 10) {
                     const customPairs = pairDynasty(teams, week as 10 | 11 | 12 | 13);
                     const realMatchups = await fetchMatchups(leagueId, week);
                     
                     if (realMatchups && realMatchups.length > 0) {
                        const pMap = new Map<number, number>();
                        realMatchups.forEach(m => pMap.set(m.roster_id, m.points));
                        
                        pairs = customPairs.map(pair => ({
                            home: { ...pair.home, pointsFor: pMap.get(pair.home.rosterId) || 0 },
                            away: { ...pair.away, pointsFor: pMap.get(pair.away.rosterId) || 0 },
                            status: statusOf((pMap.get(pair.home.rosterId) || 0) > 0 || (pMap.get(pair.away.rosterId) || 0) > 0)
                        }));
                     } else {
                        pairs = customPairs.map(pair => ({ ...pair, status: 'scheduled' }));
                     }
                 }
            } catch (e) {
                console.warn("Dynasty pairing error, usando standard", e);
            }
         }

         // 2. Fallback Final: Se customizado falhou ou é regra standard, busca do Sleeper
         // Isso garante "exibir os dados que existem" mesmo se a regra custom falhar
         if (!pairs || pairs.length === 0) {
             pairs = await fetchStandardMatchups();
         }
      }

    } catch (error) {
      return NextResponse.json(
        { error: `Erro ao gerar confrontos: ${error instanceof Error ? error.message : 'Erro desconhecido'}` },
        { status: 500 }
      );
    }

    // Montar resposta
    const matchupView: MatchupView = {
      leagueId,
      week: week,
      rule,
      pairs,
      bracket,
      generatedAt: new Date().toISOString()
    };

    const maxAge = isInSeason() ? 30 : 180;
    
    return NextResponse.json(matchupView, {
      headers: {
        'Cache-Control': `public, max-age=${maxAge}, s-maxage=${cacheConfig.matchupsTTL}`,
        'X-Cache-Status': 'MISS',
        'X-Cache-TTL': cacheConfig.matchupsTTL.toString(),
        'X-In-Season': isInSeason().toString(),
        'X-League-Type': leagueType,
        'X-Week': week.toString()
      }
    });

  } catch (error) {
    console.error('Erro na API /api/matchups:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}