// Espacements, rayons et styles d'élévation partagés pour une UI homogène
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  radiusSm: 10,
  radiusMd: 16,
  radiusLg: 22,
  radiusXl: 26,
  radiusFull: 999,
  screenMax: 1120,
  sidebarWidth: 264,
  sidebarWidthCompact: 212,
  sidebarBreakpoint: 520,
  desktopBreakpoint: 1024,
  tabBarSpace: 104,
};

// Ombres légères teintées émeraude (compatibles iOS, Android et web)
export const shadows = {
  card: {
    shadowColor: '#0F4C3A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  button: {
    shadowColor: '#0F4C3A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
};
