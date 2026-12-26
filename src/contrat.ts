export interface Etat {
  // Un bit par boule absente.
  manque: number
  appui: boolean
  // Le plateau change de position d’un coup.
  direct: boolean
}

export type Vue = {
  afficher(etat: Etat): void
  orienter(direction: -1 | 0 | 1): void
  // Dessine une seule boule, ou le plateau vide avec -1. Sert à fabriquer les images fixes.
  isoler(boule: number, manque: number, appui: boolean): void
  detruire(): void
}

export interface Commandes {
  reperer?(boule: number, x: number, y: number, rayon: number): void
  basculer(boule: number): void
  secours(): void
}

declare global {
  interface Window {
    installerVolume?: (toile: HTMLCanvasElement, commandes: Commandes) => Promise<Vue>
  }
}
