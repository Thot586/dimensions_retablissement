// Les places du plateau, comme dans atelier/boules.py : x, z.
export const places = [
  [0, -0.1],
  [-2.12, -1.12],
  [0, 2.28],
  [2.12, -1.12],
] as const

export const absente = (manque: number, boule: number) => Boolean(manque & (1 << boule))

export const absentes = (manque: number) => [0, 1, 2, 3].filter((i) => absente(manque, i))

// Le plateau penche vers le côté le plus chargé. Sans la boule du centre, il descend.
export function posture(manque: number, appui: boolean) {
  if (appui) return { x: 0, z: 0, y: 0 }
  let x = 0,
    z = 0
  for (const i of absentes(manque).filter((i) => i > 0)) {
    x += places[i][0]
    z += places[i][1]
  }
  return { x: -z * 0.05, z: x * 0.05, y: absente(manque, 0) ? -0.2 : 0 }
}

export function effet(manque: number, appui: boolean) {
  if (!manque) return appui ? 'Rien ne manque. L’appui est là, au cas où.' : 'Le plateau est droit.'
  if (appui) return 'L’appui tient le plateau droit. La place vide reste visible.'
  const { x, z, y } = posture(manque, false)
  const penche = Math.hypot(x, z) > 0.02
  if (penche && y) return 'Le plateau penche et descend. Les autres boules tiennent.'
  if (penche) return 'Le plateau penche. Les autres boules tiennent.'
  return manque === 15 ? 'Le plateau descend.' : 'Le plateau descend. Les autres boules tiennent.'
}
