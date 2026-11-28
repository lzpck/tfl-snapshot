'use client';

import { useState, useEffect, useRef, type KeyboardEvent } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { HistoryData } from '../types';
import { ChampionsList } from '../components/ChampionsList';
import { AnnualStandings } from '../components/AnnualStandings';
import { HeadToHead } from '../components/HeadToHead';
import { AllTimeTable } from '../components/AllTimeTable';

const TABS = [
  { id: 'champions', label: 'Campeões', short: 'Campeões' },
  { id: 'standings', label: 'Classificação', short: 'Classif.' },
  { id: 'matchups', label: 'Confrontos', short: 'Confrontos' },
  { id: 'alltime', label: 'All-Time', short: 'All-Time' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const isTab = (v: string | null): v is TabId => TABS.some(t => t.id === v);

export default function HistoryPage() {
  const params = useParams();
  const leagueType = params.leagueType as string;

  const [historyData, setHistoryData] = useState<HistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [activeTab, setActiveTab] = useState<TabId>('champions');
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Validar leagueType
  const isValidLeagueType = ['redraft', 'dynasty'].includes(leagueType);

  // Aba na URL (?tab=): permite link direto e sobrevive ao refresh.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (isTab(t)) setActiveTab(t);
  }, []);

  const selectTab = (id: TabId) => {
    setActiveTab(id);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', id);
    window.history.replaceState(null, '', url);
  };

  const onTabKeyDown = (e: KeyboardEvent, index: number) => {
    const last = TABS.length - 1;
    const next =
      e.key === 'ArrowRight' ? (index === last ? 0 : index + 1)
      : e.key === 'ArrowLeft' ? (index === 0 ? last : index - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : -1;
    if (next < 0) return;
    e.preventDefault();
    selectTab(TABS[next].id);
    tabRefs.current[TABS[next].id]?.focus();
  };

  useEffect(() => {
    if (!isValidLeagueType) {
      setError('Tipo de liga inválido');
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`/api/history?leagueType=${leagueType}`, { signal: controller.signal });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Erro ao carregar histórico');
        }

        const data: HistoryData = await response.json();
        setHistoryData(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchHistory();
    return () => controller.abort();
  }, [leagueType, isValidLeagueType, attempt]);

  if (loading) {
    return (
      <div role="status" aria-busy="true" className="container mx-auto max-w-5xl px-4 py-8">
        <span className="sr-only">Carregando histórico…</span>
        <div className="motion-safe:animate-pulse" aria-hidden="true">
          <div className="h-8 bg-surface-hover w-1/3 mb-4 rounded"></div>
          <div className="h-4 bg-surface-hover w-1/4 mb-8 rounded"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => <div key={i} className="h-24 bg-surface-hover rounded-lg"></div>)}
          </div>
        </div>
      </div>
    );
  }

  if (error || !isValidLeagueType) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <div role="alert" className="bg-surface border border-danger/40 rounded-xl p-6 max-w-lg mx-auto">
          <h1 className="text-lg font-bold text-danger mb-2">Não foi possível carregar o histórico</h1>
          <p className="text-sm text-text-muted mb-4">{isValidLeagueType ? error : 'Esta liga não existe.'}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {isValidLeagueType && (
              <button
                onClick={() => setAttempt(a => a + 1)}
                className="min-h-11 rounded-lg bg-accent-solid px-5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
              >
                Tentar de novo
              </button>
            )}
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-5 text-sm font-medium transition-colors hover:bg-surface-hover"
            >
              Voltar para Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="font-sans text-text">
      <div className="container mx-auto px-4 py-8 max-w-5xl">

        {/* Header */}
        <div className="mb-8">
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-text-muted hover:text-text">
            ← Voltar
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight text-text mb-2">
            Histórico: {leagueType === 'dynasty' ? 'TFL: Dynasty' : 'TFL: Classic'}
          </h1>
          <p className="text-text-muted text-sm">
            Hall da Fama, classificações anuais e matriz de rivalidades.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Seções do histórico"
          className="flex items-center gap-1 mb-8 bg-surface p-1 rounded-lg border border-border w-fit max-w-full overflow-x-auto"
        >
          {TABS.map((tab, i) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={el => { tabRefs.current[tab.id] = el; }}
                role="tab"
                id={`tab-${tab.id}`}
                aria-label={tab.label}
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(tab.id)}
                onKeyDown={e => onTabKeyDown(e, i)}
                className={`min-h-11 shrink-0 px-2 text-[13px] sm:px-6 sm:text-sm rounded-md font-medium transition-colors ${
                  selected
                    ? 'bg-accent-solid text-white shadow-sm'
                    : 'text-text-muted hover:text-text hover:bg-surface-hover'
                }`}
              >
                <span className="sm:hidden">{tab.short}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          tabIndex={0}
          className="motion-safe:animate-in motion-safe:fade-in duration-300"
        >
          {activeTab === 'champions' && historyData && (
            <ChampionsList seasons={historyData.seasons} matches={historyData.matches} />
          )}

          {activeTab === 'standings' && historyData && (
            <AnnualStandings seasons={historyData.seasons} />
          )}

          {activeTab === 'matchups' && historyData && (
            <HeadToHead matches={historyData.matches || []} />
          )}

          {activeTab === 'alltime' && historyData && (
            <AllTimeTable rows={historyData.allTime || []} leagueType={leagueType} />
          )}
        </div>

      </div>
    </div>
  );
}
