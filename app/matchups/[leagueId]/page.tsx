'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { MatchupView } from '@/lib/matchups';
import MatchupCard from '@/app/components/MatchupCard';
import Bracket from '@/app/components/Bracket';
import { getLeagueConfig } from '@/lib/env-validation';
import {
  ChevronRightIcon,
  ChevronLeftIcon,
  CalendarDaysIcon,
  TrophyIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';

// shortcut: 17 semanas fixas (temporada NFL regular); subir para config se a liga mudar de calendário
const MAX_WEEK = 17;

const weekFromUrl = () => {
  const w = parseInt(new URLSearchParams(window.location.search).get('week') || '', 10);
  return w >= 1 && w <= MAX_WEEK ? w : null;
};

export default function MatchupsPage() {
  const params = useParams();
  const leagueId = params.leagueId as string;

  const leagueConfig = useMemo(() => getLeagueConfig(), []);

  const [matchupData, setMatchupData] = useState<MatchupView | null>(null);
  const [leagueInfo, setLeagueInfo] = useState<{ week: number; season: string; previousLeagueId?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const forceFresh = useRef(false); // vale só para a próxima requisição (atualização manual)

  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'list' | 'bracket'>('list');

  const { leagueName, schedule } = useMemo(() => {
    const type = leagueId === leagueConfig.redraft ? 'redraft' : 'dynasty';
    return {
      leagueName: type === 'redraft' ? 'TFL: Classic' : 'TFL: Dynasty',
      schedule: {
        regular: type === 'redraft' ? { start: 1, end: 14 } : { start: 1, end: 13 },
        playoffs: type === 'redraft' ? { start: 15, end: 17 } : { start: 14, end: 17 },
      },
    };
  }, [leagueId, leagueConfig]);

  // Semana atual, temporada e liga anterior; o fetch de confrontos só começa depois disto
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let info = { week: 1, season: '', previousLeagueId: undefined as string | undefined };
      try {
        const [leagueRes, standingsRes] = await Promise.all([
          fetch(`https://api.sleeper.app/v1/league/${leagueId}`),
          fetch(`/api/standings?league=${leagueId}&limit=1`),
        ]);
        const league = leagueRes.ok ? await leagueRes.json() : null;
        const standings = standingsRes.ok ? await standingsRes.json() : null;
        info = {
          week: standings?.week || 1,
          season: league?.season || '',
          previousLeagueId: league?.previous_league_id,
        };
      } catch (e) {
        console.error('Failed to fetch league info', e);
      }
      if (cancelled) return;
      setLeagueInfo(info);
      setSelectedWeek(weekFromUrl() ?? Math.max(1, Math.min(info.week, MAX_WEEK)));
    })();
    return () => { cancelled = true; };
  }, [leagueId]);

  // Semana na URL: refresh e link compartilhado voltam para a mesma semana
  useEffect(() => {
    if (!leagueInfo) return;
    const url = new URL(window.location.href);
    url.searchParams.set('week', String(selectedWeek));
    window.history.replaceState(null, '', url);
  }, [selectedWeek, leagueInfo]);

  useEffect(() => {
    if (!leagueId || !leagueInfo) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(false);
      try {
        let url = `/api/matchups?league=${leagueId}&week=${selectedWeek}`;
        if (viewMode === 'bracket') url += '&view=bracket';

        const response = await fetch(url, forceFresh.current ? { cache: 'no-store' } : undefined);
        if (cancelled) return;

        if (!response.ok) {
          // 4xx = semana sem dados (vazio); 5xx = falha real (erro com retry)
          setMatchupData(null);
          setError(response.status >= 500);
          return;
        }
        const data: MatchupView = await response.json();
        forceFresh.current = false;
        setMatchupData(data);
        // hora em que a API gerou o dado (pode vir de cache), não a do navegador
        setUpdatedAt(data.generatedAt ? new Date(data.generatedAt) : new Date());
      } catch (err) {
        if (cancelled) return;
        console.warn('Matchup fetch error:', err);
        setMatchupData(null);
        setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [leagueId, leagueInfo, selectedWeek, viewMode, reloadKey]);

  const currentWeek = Math.max(1, Math.min(leagueInfo?.week || 1, MAX_WEEK));
  const isPlayoffWeek = selectedWeek >= schedule.playoffs.start; // bracket e rótulo de playoffs
  const hasMatchups = matchupData && (matchupData.pairs.length > 0 || (matchupData.bracket && matchupData.bracket.length > 0));

  const refresh = () => {
    forceFresh.current = true;
    setReloadKey((k) => k + 1);
  };

  const statusMessage = loading
    ? 'Carregando confrontos…'
    : error
      ? 'Não foi possível carregar os confrontos.'
      : !hasMatchups
        ? `Semana ${selectedWeek} sem confrontos.`
        : viewMode === 'bracket'
          ? 'Bracket dos playoffs carregado.'
          : `Semana ${selectedWeek}, ${matchupData?.pairs.length} confrontos.`;

  const goToWeek = useCallback((week: number) => {
    const next = Math.max(1, Math.min(week, MAX_WEEK));
    setSelectedWeek(next);
    if (next < schedule.playoffs.start) setViewMode('list');
  }, [schedule.playoffs.start]);

  // ← / → trocam de semana, exceto quando o foco está num campo (select, input)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
      if (e.key === 'ArrowLeft') goToWeek(selectedWeek - 1);
      if (e.key === 'ArrowRight') goToWeek(selectedWeek + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedWeek, goToWeek]);

  const weekOption = (w: number) => (
    <option key={w} value={w}>
      Semana {w}{w === currentWeek ? ' · atual' : ''}
    </option>
  );
  const regularWeeks = Array.from({ length: schedule.regular.end - schedule.regular.start + 1 }, (_, i) => schedule.regular.start + i);
  const playoffWeeks = Array.from({ length: MAX_WEEK - schedule.playoffs.start + 1 }, (_, i) => schedule.playoffs.start + i);

  const stepBtn = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-text transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40';
  const toggleBtn = (active: boolean) =>
    `flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed ${
      active ? 'bg-surface-hover text-text ring-1 ring-border' : 'text-text-muted hover:text-text hover:bg-surface-hover disabled:hover:bg-transparent disabled:hover:text-text-muted'
    }`;

  return (
    <div className="min-h-screen bg-background pb-12 text-text">
      <div className="container mx-auto max-w-6xl px-4 py-6 sm:py-8">
        <Link href="/" className="inline-block py-1 text-sm text-text-muted transition-colors hover:text-text">
          ← Voltar
        </Link>

        <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Confrontos</h1>
            <p className="mt-1 text-sm text-text-muted">
              <span className="font-semibold text-text">{leagueName}</span>
              {leagueInfo?.season ? ` · Temporada ${leagueInfo.season}` : ''}
            </p>
          </div>

          <div className="flex w-fit rounded-lg border border-border bg-surface p-1" role="group" aria-label="Modo de visualização">
            <button onClick={() => setViewMode('list')} aria-pressed={viewMode === 'list'} className={toggleBtn(viewMode === 'list')}>
              Lista
            </button>
            <button
              onClick={() => setViewMode('bracket')}
              aria-pressed={viewMode === 'bracket'}
              disabled={!isPlayoffWeek}
              className={toggleBtn(viewMode === 'bracket')}
            >
              Bracket
              {!isPlayoffWeek && <span className="text-xs">a partir da sem. {schedule.playoffs.start}</span>}
            </button>
          </div>
        </div>

        {/* Navegação de semana: anterior / seletor / próxima */}
        <div className="mt-6 flex items-center gap-2">
          <button className={stepBtn} onClick={() => goToWeek(selectedWeek - 1)} disabled={selectedWeek <= 1} aria-label="Semana anterior">
            <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
          </button>
          <select
            value={selectedWeek}
            onChange={(e) => goToWeek(Number(e.target.value))}
            aria-label="Semana"
            className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-base font-semibold text-text sm:max-w-xs sm:flex-none"
          >
            <optgroup label="Temporada regular">{regularWeeks.map(weekOption)}</optgroup>
            <optgroup label="Playoffs">{playoffWeeks.map(weekOption)}</optgroup>
          </select>
          <button className={stepBtn} onClick={() => goToWeek(selectedWeek + 1)} disabled={selectedWeek >= MAX_WEEK} aria-label="Próxima semana">
            <ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
          </button>
          {selectedWeek !== currentWeek && (
            <button
              onClick={() => goToWeek(currentWeek)}
              className="ml-1 min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-accent-text transition-colors hover:bg-surface-hover"
            >
              Semana atual
            </button>
          )}
        </div>

        <div className="mt-8" aria-busy={loading}>
          <p className="sr-only" role="status">{statusMessage}</p>
          {loading ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-52 rounded-xl border border-border bg-surface motion-safe:animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-border py-16 text-center">
              <h2 className="mb-2 text-xl font-bold">Não foi possível carregar os confrontos</h2>
              <p className="mx-auto mb-6 max-w-md text-text-muted">Houve uma falha ao buscar os dados desta semana. Tente de novo em instantes.</p>
              <button
                onClick={refresh}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-solid px-5 font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
                Tentar novamente
              </button>
            </div>
          ) : !hasMatchups ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-border py-16 text-center">
              <CalendarDaysIcon className="mx-auto mb-4 h-10 w-10 text-text-muted" aria-hidden="true" />
              <h2 className="mb-2 text-xl font-bold">Semana {selectedWeek} sem confrontos</h2>
              <p className="mx-auto mb-6 max-w-md text-text-muted">
                A plataforma ainda não definiu os confrontos desta semana. Eles aparecem aqui assim que forem liberados.
              </p>
              {leagueInfo?.previousLeagueId && (
                <Link
                  href={`/matchups/${leagueInfo.previousLeagueId}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-5 font-medium transition-colors hover:bg-surface-hover"
                >
                  Ver temporada anterior
                  <ChevronRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          ) : (
            <>
              {viewMode === 'list' && (
                <>
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-xl font-bold">
                      {isPlayoffWeek
                        ? <TrophyIcon className="h-5 w-5 text-gold" aria-hidden="true" />
                        : <CalendarDaysIcon className="h-5 w-5 text-accent-text" aria-hidden="true" />}
                      Semana {matchupData?.week}{isPlayoffWeek ? ' · Playoffs' : ''}
                    </h2>
                    <div className="flex items-center gap-1 text-sm text-text-muted">
                      {updatedAt && <span>Atualizado às {updatedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>}
                      <button
                        onClick={refresh}
                        className="flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-surface-hover hover:text-text"
                        aria-label="Atualizar confrontos"
                      >
                        <ArrowPathIcon className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {matchupData?.pairs.map((pair, index) => (
                      <MatchupCard key={`${pair.home.rosterId}-${pair.away.rosterId}-${index}`} pair={pair} />
                    ))}
                  </div>
                </>
              )}

              {viewMode === 'bracket' && matchupData?.bracket && (
                <div className="min-h-[600px] overflow-x-auto rounded-xl border border-border bg-surface p-6">
                  <h2 className="mb-6 flex items-center gap-2 text-xl font-bold">
                    <TrophyIcon className="h-6 w-6 text-gold" aria-hidden="true" />
                    Bracket dos Playoffs
                  </h2>
                  <Bracket bracket={matchupData.bracket} />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
