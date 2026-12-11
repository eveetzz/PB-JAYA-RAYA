const LEVEL_THEME = {
  Nasional: {
    accent: 'bg-brand/80 group-hover:bg-brand',
    borderAccent: 'border-brand',
    badge: 'bg-brand-light text-brand',
    hoverBorder: 'hover:border-brand/50',
    hoverText: 'group-hover:text-brand',
    focusRing: 'focus:ring-brand/20',
    heroGradient: 'bg-gradient-to-br from-brand via-brand to-brand-dark',
    heroBadgeText: 'text-brand',
  },
  Internasional: {
    accent: 'bg-blue-600/80 group-hover:bg-blue-600',
    borderAccent: 'border-blue-600',
    badge: 'bg-blue-50 text-blue-700',
    hoverBorder: 'hover:border-blue-600/50',
    hoverText: 'group-hover:text-blue-600',
    focusRing: 'focus:ring-blue-600/20',
    heroGradient: 'bg-gradient-to-br from-blue-600 via-blue-600 to-blue-800',
    heroBadgeText: 'text-blue-700',
  },
};

export const getLevelTheme = (level) =>
  LEVEL_THEME[level] || LEVEL_THEME.Nasional;
