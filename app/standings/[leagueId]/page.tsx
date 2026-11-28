'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeftIcon } from '@heroicons/react/24/outline';

type LeagueType = 'redraft' | 'dynasty';

interface Team {
  rank: number;
  rosterId: number;
  ownerId: string;
  displayName: string;
  avatarUrl?: string;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
}

interface StandingsData {
  leagueId: string;
  leagueName: string;
  leagueType: LeagueType;
  season: string;
  week: number;
  teams: Team[];
}

const MODES = [
  { id: 'sleeper', label: 'Padrão', help: 'Ordem oficial do Sleeper: aproveitamento e, no empate, pontos feitos (PF).' },
  { id: 'race', label: 'Corrida (PF)', help: 'As 6 primeiras vagas seguem a campanha. A 7ª vaga é de quem tiver mais pontos feitos (PF) entre os demais.' },
] as const;

const PLAYOFFS: Record<LeagueType, { totalSeeds: number; byeSeeds: number; description: string }> = {
  redraft: { totalSeeds: 7, byeSeeds: 1, description: 'Os 7 primeiros vão aos playoffs; o 1º lugar folga na primeira rodada (bye).' },
  dynasty: { totalSeeds: 6, byeSeeds: 2, description: 'Os 6 primeiros vão aos playoffs; o 1º e o 2º lugares folgam na primeira rodada (bye).' },
};

const fmt = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const PODIUM = ['text-gold', 'text-silver', 'text-bronze'];

const TH = 'px-1.5 sm:px-4 py-3 text-xs font-semibold uppercase tracking-wide text-text-muted';

export default function StandingsPage() {
  const leagueId = useParams().leagueId as string;

  const [fetched, setFetched] = useState<StandingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<(typeof MODES)[number]['id']>('sleeper');
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const latestRequest = useRef(0);

  // Ao trocar de liga, não mostra a tabela da liga anterior enquanto a nova carrega
  const data = fetched?.leagueId === leagueId ? fetched : null;

  const load = useCallback(async () => {
    const id = ++latestRequest.current; // só a requisição mais recente pode atualizar a tela
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/standings?league=${leagueId}&sort=${mode === 'race' ? 'points-race' : 'sleeper'}`);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || 'Erro ao carregar a classificação');
      }
      const json = await res.json();
      if (id !== latestRequest.current) return;
      setFetched(json);
      setFetchedAt(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      if (id === latestRequest.current) setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      if (id === latestRequest.current) setLoading(false);
    }
  }, [leagueId, mode]);

  useEffect(() => {
    load();
  }, [load]);

  const playoffs = PLAYOFFS[data?.leagueType ?? 'redraft'];
  const isRedraft = (data?.leagueType ?? 'redraft') === 'redraft';
  const raceView = mode === 'race' && isRedraft;

  // Mantém a tabela visível durante a troca de modo; o esqueleto só aparece na primeira carga
  if (loading && !data) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl" role="status" aria-live="polite">
        <span className="sr-only">Carregando classificação…</span>
        <div className="h-8 w-48 rounded bg-surface-hover mb-3" />
        <div className="h-4 w-32 rounded bg-surface-hover mb-8" />
        <div className="rounded-xl border border-border bg-surface divide-y divide-border">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className="h-8 w-8 rounded-full bg-surface-hover" />
              <div className="h-4 flex-1 rounded bg-surface-hover" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex justify-center items-center min-h-[50vh] p-4">
        <div role="alert" className="bg-surface border border-danger/40 rounded-xl p-8 max-w-md text-center">
          <h1 className="text-lg font-bold text-danger mb-2">Não foi possível carregar a classificação</h1>
          <p className="text-text-muted mb-6">{error}</p>
          <button
            onClick={load}
            className="bg-accent-solid hover:bg-accent-solid/90 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const raceLeader = data.teams[6];

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-5xl">
      <header className="mb-6">
        <Link
          href="/"
          className="group inline-flex items-center text-sm font-medium text-text-muted hover:text-text transition-colors mb-3"
        >
          <ChevronLeftIcon className="w-4 h-4 mr-1 group-hover:-translate-x-0.5 transition-transform" aria-hidden="true" />
          Voltar ao início
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">{data.leagueName}</h1>
        <p className="text-sm text-text-muted mt-1">
          Temporada {data.season} · Semana {data.week}
        </p>
      </header>

      {isRedraft && (
        <div className="mb-4">
          <div role="group" aria-label="Modo de ordenação" className="inline-flex p-1 gap-1 bg-surface-hover rounded-lg border border-border">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`min-h-10 px-4 rounded-md text-sm font-medium transition-colors ${
                  mode === m.id ? 'bg-accent-solid text-white shadow-sm' : 'text-text-muted hover:text-text'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-text-muted max-w-prose">{MODES.find((m) => m.id === mode)?.help}</p>
        </div>
      )}

      {error && (
        <p role="alert" className="mb-3 text-sm text-danger">
          Não foi possível atualizar: {error}.{' '}
          <button onClick={load} className="underline underline-offset-2 font-medium">
            Tentar de novo
          </button>
        </p>
      )}

      <h2 className="sr-only">Classificação</h2>
      <div
        className={`bg-surface rounded-xl border border-border overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}
        aria-busy={loading}
      >
        {data.teams.length === 0 ? (
          <p className="p-8 text-center text-text-muted">Nenhum time encontrado para esta liga.</p>
        ) : (
          <table className="w-full text-sm">
            <caption className="sr-only">
              Classificação de {data.leagueName}, semana {data.week}
            </caption>
            <thead className="bg-surface-hover/50 border-b border-border">
              <tr>
                <th scope="col" className={`${TH} text-left w-8 sm:w-14`}>Pos</th>
                <th scope="col" className={`${TH} text-left`}>Time</th>
                <th scope="col" className={`${TH} text-center`}>V-D-E</th>
                <th scope="col" className={`${TH} text-center hidden sm:table-cell`}>PCT</th>
                <th scope="col" className={`${TH} text-right`}>PF</th>
                {raceView && <th scope="col" className={`${TH} text-right`}>Dif. 7º</th>}
                <th scope="col" className={`${TH} text-right hidden sm:table-cell`}>PA</th>
              </tr>
            </thead>
            <tbody>
              {data.teams.map((team, index) => {
                const seed = index + 1; // data.teams já vem ordenada pelo modo escolhido
                const isBye = seed <= playoffs.byeSeeds;
                const isPlayoff = seed <= playoffs.totalSeeds;
                const isWildcard = raceView && seed === 7;
                const games = team.wins + team.losses + team.ties;
                const pct = games > 0 ? ((team.wins + 0.5 * team.ties) / games) * 100 : 0;
                const record = `${team.wins}-${team.losses}${team.ties > 0 ? `-${team.ties}` : ''}`;
                const cut = seed === playoffs.totalSeeds;

                const status = isBye ? 'Bye' : isWildcard ? 'Wildcard · líder em PF' : isPlayoff ? 'Playoffs' : null;
                const statusColor = isBye ? 'text-success' : 'text-accent-text';

                return (
                  <tr
                    key={team.rosterId}
                    className={`transition-colors hover:bg-surface-hover/60 ${isPlayoff ? 'bg-accent/5' : ''} ${
                      cut ? '[&>td]:border-b-2 [&>td]:border-accent-solid' : '[&>td]:border-b [&>td]:border-border last:[&>td]:border-b-0'
                    }`}
                  >
                    <td className={`px-1.5 sm:px-4 py-3 text-base font-bold ${PODIUM[index] ?? 'text-text-muted'}`}>{seed}</td>
                    <td className="px-1.5 sm:px-4 py-3 max-w-[8rem] sm:max-w-none">
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                        {team.avatarUrl ? (
                          <Image
                            src={team.avatarUrl}
                            alt=""
                            width={40}
                            height={40}
                            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover border border-border shrink-0"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-surface-hover border border-border flex items-center justify-center text-xs font-bold text-text-muted shrink-0"
                          >
                            {team.displayName.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-text truncate">{team.displayName}</div>
                          {status && <div className={`text-xs font-medium truncate ${statusColor}`}>{status}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-1.5 sm:px-4 py-3 text-center font-medium text-text whitespace-nowrap">{record}</td>
                    <td className="px-4 py-3 text-center text-text-muted hidden sm:table-cell">{Math.round(pct)}%</td>
                    <td className="px-1.5 sm:px-4 py-3 text-right font-medium text-text">{fmt(team.pointsFor)}</td>
                    {raceView && (
                      <td className="px-1.5 sm:px-4 py-3 text-right font-medium whitespace-nowrap">
                        {seed < 7 ? (
                          <>
                            <span aria-hidden="true" className="text-text-muted">—</span>
                            <span className="sr-only">no top 6 por campanha</span>
                          </>
                        ) : seed === 7 ? (
                          <span className="text-success">Líder</span>
                        ) : (
                          <span className="text-danger">−{fmt(raceLeader.pointsFor - team.pointsFor)}</span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3 text-right text-text-muted hidden sm:table-cell">{fmt(team.pointsAgainst)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-4 space-y-1 text-xs text-text-muted">
        <p>{playoffs.description}</p>
        <p>V-D-E: vitórias, derrotas, empates · PCT: aproveitamento · PF: pontos feitos · PA: pontos sofridos</p>
        {fetchedAt && <p>Dados do Sleeper, carregados às {fetchedAt}.</p>}
      </div>
    </div>
  );
}
