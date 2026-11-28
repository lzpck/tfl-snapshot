import Image from 'next/image';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import type { Pair } from '@/lib/matchups';
import type { Team } from '@/lib/sleeper';

interface MatchupCardProps {
  pair: Pair;
}

const STATUS = {
  final: { text: 'Final', className: 'border border-border text-text-muted' },
  in_progress: { text: 'Em andamento', className: 'border border-border text-success' },
  scheduled: { text: 'Agendado', className: 'border border-border text-text-muted' },
} as const;

function TeamColumn({ team, status, isWinner, isLoser }: {
  team: Team;
  status: 'scheduled' | 'in_progress' | 'final';
  isWinner: boolean;
  isLoser: boolean;
}) {
  const isBye = team.ownerId === 'bye';
  const hasScore = !isBye && status !== 'scheduled';
  const avatarClass = `h-12 w-12 rounded-full border-2 border-border ${isLoser ? 'opacity-50 grayscale' : ''}`;

  return (
    <div className="flex min-w-0 flex-col items-center text-center">
      {team.avatarUrl ? (
        <Image src={team.avatarUrl} alt="" width={48} height={48} className={`${avatarClass} object-cover`} />
      ) : (
        <div className={`${avatarClass} flex items-center justify-center bg-surface-hover text-lg font-bold text-text`} aria-hidden="true">
          {team.displayName.charAt(0)}
        </div>
      )}

      <h3
        className={`mt-2 flex min-h-[2.5rem] w-full items-center justify-center gap-1 text-sm leading-tight ${isWinner ? 'font-bold text-text' : 'font-semibold text-text-muted'}`}
        title={team.displayName}
      >
        <span className="line-clamp-2 break-words">{team.displayName}</span>
        {isWinner && (
          <>
            <CheckCircleIcon className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <span className="sr-only">Vencedor</span>
          </>
        )}
      </h3>

      {!isBye && (
        <p className="mt-0.5 text-xs tabular-nums text-text-muted">
          <span className="sr-only">Posição </span>#{team.rank}
          <span aria-hidden="true"> · </span>
          <span className="sr-only">, campanha </span>
          {team.wins}-{team.losses}{team.ties > 0 ? `-${team.ties}` : ''}
        </p>
      )}

      <p className={`mt-2 text-2xl font-bold tabular-nums sm:text-3xl ${isWinner || status === 'in_progress' ? 'text-text' : 'text-text-muted'}`}>
        {hasScore ? team.pointsFor.toFixed(2) : '—'}
      </p>
    </div>
  );
}

export default function MatchupCard({ pair }: MatchupCardProps) {
  const { home, away } = pair;
  const isBye = away.ownerId === 'bye';
  // Sem status da API, qualquer ponto conta como em andamento (nunca coroa vencedor)
  const status = pair.status || (home.pointsFor > 0 || away.pointsFor > 0 ? 'in_progress' : 'scheduled');
  const isFinal = status === 'final' && !isBye;
  const homeWin = isFinal && home.pointsFor > away.pointsFor;
  const awayWin = isFinal && away.pointsFor > home.pointsFor;
  const margin = Math.abs(home.pointsFor - away.pointsFor);
  const badge = isBye ? { text: 'Folga', className: STATUS.scheduled.className } : STATUS[status];

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <span className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium ${badge.className}`}>
          {status === 'in_progress' && !isBye && (
            <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
          )}
          {badge.text}
        </span>
        {status !== 'scheduled' && !isBye && margin > 0 && (
          <span className="text-xs tabular-nums text-text-muted">Diferença {margin.toFixed(2)}</span>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 p-4">
        <TeamColumn team={home} status={status} isWinner={homeWin} isLoser={awayWin} />
        <span className="pt-3 text-sm font-medium text-text-muted" aria-hidden="true">×</span>
        <TeamColumn team={away} status={status} isWinner={awayWin} isLoser={homeWin} />
      </div>
    </article>
  );
}
