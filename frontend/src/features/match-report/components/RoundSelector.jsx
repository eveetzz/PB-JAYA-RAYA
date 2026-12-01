import { ROUNDS, ROUND_LABEL } from '../constants';

export default function RoundSelector({ rounds = [], active, onSelect }) {
  const existing = new Set(rounds.map((round) => round.babak));

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-bold uppercase tracking-wide text-muted">
        Pilih Babak
      </span>
      <div className="flex flex-wrap gap-2">
        {ROUNDS.map((round) => {
          const enabled = existing.has(round);
          const isActive = active === round;

          return (
            <button
              key={round}
              type="button"
              disabled={!enabled}
              onClick={() => enabled && onSelect(round)}
              title={enabled ? ROUND_LABEL[round] : 'Babak belum diinput'}
              className={`min-w-[56px] px-2.5 sm:min-w-[64px] sm:px-3 rounded py-2 text-xs font-bold transition ${
                isActive
                  ? 'bg-brand text-white'
                  : enabled
                    ? 'border border-brand bg-white text-brand hover:bg-red-50'
                    : 'cursor-not-allowed border border-line bg-surface text-muted/50'
              }`}
            >
              {round}
            </button>
          );
        })}
      </div>
    </div>
  );
}
