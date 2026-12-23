// De vijf daken: kleuren, gevaren en muziek. Elk dak telt drie rondes.
//   moves  kans per omwenteling op een ander ritme van de lijn
//   pot    kans op een vallende bloempot (of ijspegel); gull: kans op een meeuw; twin: twee lijnen
export const DAKEN = [
  {
    id: 'pannen', name: 'De pannendaken', tip: 'Een kalme ochtend. Zoek het ritme.',
    sky: ['#7fd1c7', '#a9e2d2', '#d3f0dc'], disc: '#fff3b0', far: '#58a9a6', mid: '#ee7f55', roof: '#c2452f', tile: '#a53523',
    ink: '#33182b', rope: '#fff8e4', accent: '#ffcf3f', light: '#fff3d6', props: 'gevels',
    moves: { traag: 0.08, snel: 0.05 },
    song: { root: 57, scale: [0, 2, 4, 7, 9], chords: [0, 5, -3, 7], lead: [0, -1, 2, 1, 4, -1, 3, 2], lead2: [4, 3, -1, 2, 1, -1, 0, 1], wave: 'triangle' },
  },
  {
    id: 'markt', name: 'Boven de markt', tip: 'Balkons vol bloempotten. Zie je een schaduw? Veeg opzij.',
    sky: ['#ff9db0', '#ffb9ae', '#ffd9b8'], disc: '#fff0cf', far: '#ef6a8c', mid: '#9a3f86', roof: '#56256b', tile: '#451a58',
    ink: '#2a0f38', rope: '#fff6e9', accent: '#ffe14d', light: '#ffe9f0', props: 'markt',
    moves: { snel: 0.15, traag: 0.06 }, pot: 0.34,
    song: { root: 55, scale: [0, 2, 3, 7, 10], chords: [0, 3, -4, -2], lead: [2, -1, 2, 3, -1, 1, 0, -1], lead2: [4, -1, 3, 2, -1, 3, 1, 0], wave: 'square' },
  },
  {
    id: 'haven', name: 'De havenkranen', tip: 'Meeuwen scheren over je hoofd. Tik kort, spring laag.',
    sky: ['#a9c8f0', '#c4daf5', '#e2edf8'], disc: '#ffffff', far: '#7596d4', mid: '#3a5cae', roof: '#1e3170', tile: '#17265b',
    ink: '#101a40', rope: '#fffbe8', accent: '#ff7a45', light: '#e9f2ff', props: 'haven',
    moves: { snel: 0.18, hapering: 0.12 }, gull: 0.34,
    song: { root: 52, scale: [0, 2, 5, 7, 10], chords: [0, 5, 7, 3], lead: [0, 2, -1, 3, -1, 2, 4, -1], lead2: [4, -1, 3, -1, 2, 0, -1, 1], wave: 'sawtooth' },
  },
  {
    id: 'kermis', name: 'Kermis bij nacht', tip: 'Twee lijnen tegelijk! Spring op elke lijn, in een vast ritme.',
    sky: ['#25124f', '#3a1c70', '#5b2a8f'], disc: '#ffe9a8', far: '#4c2a8c', mid: '#cf3a7c', roof: '#160a33', tile: '#221148',
    ink: '#0d0522', rope: '#fdf4ff', accent: '#57f0cd', light: '#ffd7ef', props: 'kermis',
    moves: { snel: 0.1, traag: 0.08 }, pot: 0.16, twin: true,
    song: { root: 58, scale: [0, 3, 5, 7, 10], chords: [0, -2, -4, 3], lead: [0, 0, 3, -1, 2, 2, 4, -1], lead2: [4, 3, -1, 2, 0, -1, 1, 2], wave: 'square' },
  },
  {
    id: 'sneeuw', name: 'Het klokkendak', tip: 'IJspegels, meeuwen en een lijn die hapert. Houd je hoofd koel.',
    sky: ['#8fb4e3', '#b7cfee', '#e4eefa'], disc: '#ffffff', far: '#7f9fd0', mid: '#4c66a6', roof: '#f4f9ff', tile: '#d3e2f4',
    ink: '#1f2a57', rope: '#ff5d52', accent: '#ff5d52', light: '#ffffff', props: 'sneeuw', snow: true,
    moves: { snel: 0.15, hapering: 0.16, traag: 0.06 }, pot: 0.24, gull: 0.2,
    song: { root: 60, scale: [0, 2, 4, 7, 11], chords: [0, -3, 5, 7], lead: [4, -1, 3, 4, -1, 2, 0, -1], lead2: [2, 3, -1, 4, -1, 3, 2, 1], wave: 'sine' },
  },
];
