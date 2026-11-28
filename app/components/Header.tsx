'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { ThemeToggle } from './ThemeToggle';

const navLink = (active: boolean, base: string) =>
  `${base} rounded-lg text-xs sm:text-sm font-medium transition-colors ${
    active ? 'bg-accent-solid text-white shadow-sm' : 'text-text-muted hover:text-text hover:bg-surface-hover'
  }`;

export default function Header() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  
  // Garante que o componente só renderize a navegação após a hidratação
  useEffect(() => {
    setMounted(true);
  }, []);
  
  // Determina se estamos em uma página de standings ou matchups
  const isStandings = mounted ? pathname.includes('/standings') : false;
  const isMatchups = mounted ? pathname.includes('/matchups') : false;
  
  // Extrai o leagueId da URL atual se estivermos em uma página específica
  const leagueIdMatch = mounted ? pathname.match(/\/(standings|matchups)\/([^/]+)/) : null;
  const currentLeagueId = leagueIdMatch ? leagueIdMatch[2] : null;

  // Em /history/<tipo>: alternar entre as duas ligas sem voltar à home
  const historyType = mounted ? pathname.match(/^\/history\/(redraft|dynasty)(?:\/|$)/)?.[1] ?? null : null;

  return (
    <header className="bg-surface border-b border-border sticky top-0 z-50 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14 sm:h-16">
          {/* Logo/Título */}
          <Link 
            href="/" 
            className="text-lg sm:text-xl font-bold text-text hover:text-accent transition-colors"
          >
            TFL Snapshot
          </Link>
          
          {/* Container para navegação e theme toggle */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Navegação - só renderiza após hidratação */}
            {mounted && currentLeagueId && (
              <nav className="flex gap-1 sm:gap-2">
                <Link
                  href={`/standings/${currentLeagueId}`}
                  className={navLink(isStandings, 'px-2 sm:px-3 py-1.5 sm:py-2')}
                >
                  Standings
                </Link>
                <Link
                  href={`/matchups/${currentLeagueId}`}
                  className={navLink(isMatchups, 'px-2 sm:px-3 py-1.5 sm:py-2')}
                >
                  Matchups
                </Link>
              </nav>
            )}
            
            {mounted && historyType && (
              <nav aria-label="Liga do histórico" className="flex gap-1 sm:gap-2">
                {([['dynasty', 'Dynasty'], ['redraft', 'Classic']] as const).map(([type, label]) => (
                  <Link
                    key={type}
                    href={`/history/${type}`}
                    aria-current={historyType === type ? 'page' : undefined}
                    className={navLink(historyType === type, 'flex min-h-11 items-center px-3')}
                  >
                    {label}
                  </Link>
                ))}
              </nav>
            )}

            {/* Theme Toggle */}
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}