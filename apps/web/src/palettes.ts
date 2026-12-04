export const palettes = {
  light: {
    name: 'Forest Field Notes',
    description: 'A forest-green journal with warm paper, sage leaves, and brass details',
    colors: ['#F5F0E4', '#DCE7D7', '#294B38', '#B38A4C'],
    tokens: {
      primary: '#294B38', accent: '#A8664A', secondary: '#829A79',
      paper: '#F5F0E4', surface: '#FFFCF5', wash: '#E7EBDD',
      backdrop: '#DCE4D9', text: '#2D352D', muted: '#5E665B', border: '#C9D0C0',
    },
  },
  beige: {
    name: 'Beige',
    description: 'Warm linen, cream paper, and earthy ink',
    colors: ['#E5D9C2', '#F4EDDF', '#65543F', '#AF7955'],
    tokens: {
      primary: '#65543F', accent: '#A6603F', secondary: '#A18D69',
      paper: '#F1E9D9', surface: '#FAF6EC', wash: '#E7DDC9',
      backdrop: '#D9CDB7', text: '#3E352A', muted: '#706556', border: '#CFC1A8',
    },
  },
  dark: {
    name: 'Dark',
    description: 'Charcoal pages, soft ivory, and muted brass',
    colors: ['#171A18', '#292D29', '#E7D3A4', '#9DAD9E'],
    tokens: {
      primary: '#E7D3A4', accent: '#D8916C', secondary: '#9DAD9E',
      paper: '#242824', surface: '#2D322D', wash: '#383E38',
      backdrop: '#171A18', text: '#F0EDE5', muted: '#B8B8AE', border: '#555C53',
    },
  },
} as const;

export type Palette = keyof typeof palettes;

const STORAGE_KEY = 'storied.appearance.palette.v2';
const LEGACY_STORAGE_KEY = 'storied.appearance.palette.v1';

export function readPalette(): Palette {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value && Object.hasOwn(palettes, value)) return value as Palette;

    const previous = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (previous === 'midnightLibrary') return 'dark';
    if (previous === 'sunlitStudio') return 'beige';
    if (previous && Object.hasOwn({plumVelvet: true, citrusPress: true, oceanGlass: true}, previous)) return 'light';
  } catch { /* Use the default when browser storage is unavailable. */ }
  return 'light';
}

export function savePalette(palette: Palette): void {
  try {
    localStorage.setItem(STORAGE_KEY, palette);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch { /* Keep the current selection for this session. */ }
}
