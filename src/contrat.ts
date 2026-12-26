export interface Etat {
  choix: number
  appui: boolean
  instant: number
}

export type Vue = {
  afficher(etat: Etat): void
  orienter(direction: -1 | 0 | 1): void
  detruire(): void
}

export interface Commandes {
  reperer?(x: number, y: number, visible: boolean): void
  choisir(index: number): void
  glisser(index: number, position: number): void
  lacher(depart: number): void
  secours(): void
}

declare global {
  interface Window {
    installerVolume?: (toile: HTMLCanvasElement, commandes: Commandes) => Promise<Vue>
  }
}
