// Class kontrol form bersama. Sumber tunggal agar state input konsisten.
// text-base di mobile mencegah auto-zoom Safari iOS saat fokus.
export const controlClass =
  'w-full h-11 px-3.5 text-base sm:text-sm bg-surface/50 border border-brand/25 rounded-lg text-ink placeholder:text-muted/70 transition focus:bg-white focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-surface disabled:text-muted disabled:cursor-not-allowed';

export const textareaClass =
  'w-full rounded-lg border border-brand/25 bg-surface/50 px-3.5 py-2.5 text-base sm:text-sm text-ink placeholder:text-muted/70 transition focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15 disabled:bg-surface disabled:text-muted';
