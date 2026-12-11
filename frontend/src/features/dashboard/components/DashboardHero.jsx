const statusBadgeClass = (status) =>
  String(status).toLowerCase() === 'aktif'
    ? 'bg-green-100 text-green-700'
    : 'bg-red-100 text-red-700';

// Hero dashboard: banner gradient merah, sapaan, statistik ringkas.
export default function DashboardHero({ title, subtitle, stats = [], status }) {
  const boxCount = stats.length + (status ? 1 : 0);
  const gridClass =
    boxCount >= 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2';

  return (
    <header className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#8B0000] via-[#C8102E] to-[#E31837] p-7 text-white shadow-sm sm:p-9">
      <div
        className="pointer-events-none absolute -bottom-16 -right-12 h-48 w-48 rounded-full bg-white/5"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-lg space-y-2">
          <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-[28px]">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm font-normal leading-relaxed text-white/90 sm:text-[15px]">
              {subtitle}
            </p>
          )}
        </div>

        <div
          className={`grid w-full shrink-0 gap-3.5 sm:gap-4 lg:w-auto ${gridClass}`}
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex min-w-0 flex-col justify-center rounded-lg border border-white/20 bg-white/10 px-4 py-4 backdrop-blur-[2px] sm:min-w-[175px] sm:px-5"
            >
              <span className="text-[11px] font-medium uppercase tracking-wider text-white/85">
                {stat.label}
              </span>
              <span className="mt-1 text-2xl font-bold leading-none tracking-tight sm:text-[32px]">
                {stat.value ?? '-'}
              </span>
              {stat.hint && (
                <span className="mt-1 text-[11px] font-medium text-white/70">
                  {stat.hint}
                </span>
              )}
            </div>
          ))}

          {status && (
            <div className="flex min-w-0 flex-col justify-center rounded-lg border border-white/20 bg-white/10 px-4 py-4 backdrop-blur-[2px] sm:min-w-[175px] sm:px-5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-white/85">
                Status
              </span>
              <span
                className={`mt-1 w-fit rounded-full px-3 py-0.5 text-xs font-semibold ${statusBadgeClass(status)}`}
              >
                {status}
              </span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}