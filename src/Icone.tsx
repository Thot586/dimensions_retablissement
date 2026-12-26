const traits = {
  soleil: 'M2 19h20M6 16a6 6 0 0 1 12 0M12 3v3M3.3 7l2 2M21 7l-2 2M2 13h1.5M20.5 13H22',
  coeur: 'M2 11Q.8 6 5 4.5q4-1.6 7 3 3-4.6 7-3Q23 6 22 11M5 15l7 6 7-6M2 12h5l2-3 3 6 2-4 2 1h6',
  main: 'M3 9h18v11H3zM7 9V6q0-2 2-2h6q2 0 2 2v3M3 13q9 3 18 0M12 14v2',
  groupe:
    'M12 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8M5.5 21a6.5 6 0 0 1 13 0M5 6a3 3 0 0 0 0 6M19 6a3 3 0 0 1 0 6M2 19q0-3 3-4M22 19q0-3-3-4',
  modele: 'M3 4.5c4-1 6-.6 9 1.4 3-2 5-2.4 9-1.4V19c-4-1-6-.6-9 1.4-3-2-5-2.4-9-1.4zM12 6v14',
  sources: 'M6 3H3v18h3V3m4 0v18m4-17 3-1 5 17-3 1z',
  fermeture: 'M5 5l14 14m0-14L5 19',
  gauche: 'M15 5l-7 7 7 7',
  droite: 'M9 5l7 7-7 7',
  lecture: 'M6 4v16l13-8z',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  debut: 'M4 10a8.3 8.3 0 1 1 1.2 7M4 4v6h6',
  appui: 'M3 5h18M5 19h14M8 5v14m8-14v14M8 15l8-8',
  cascade: 'M3 6v13m5-13v13m3.5-12L14 19m2-10 5 10',
  tourner: 'M6 8C0 10 0 16 10 17m-3-4 3 4-4 3M18 16c6-2 6-8-4-9m3 4-3-4 4-3',
  vue: 'M12 3 2 8v9l10 5 10-5V8zM2 8l10 5 10-5M12 13v9',
  imprimer: 'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h1',
  plus: 'M5 12h14M12 5v14',
  coche: 'M4 12l5 5L20 6',
  info: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 11v5m0-9v.4',
  externe: 'M6 18 18 6M7 6h11v11',
  grand: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  petit: 'M10 4v6H4m10-6v6h6m0 4h-6v6m-4 0v-6H4',
}
export function Icone({ nom, taille = 22 }: { nom: keyof typeof traits; taille?: number }) {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill={nom === 'lecture' || nom === 'pause' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={traits[nom]} />
    </svg>
  )
}
