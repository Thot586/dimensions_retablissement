declare module '*.glb' {
  const contenu: Uint8Array<ArrayBuffer>
  export default contenu
}

// Pas encore dans les types de TypeScript : reçoit le geste « retour » d'Android et la touche Échap.
declare class CloseWatcher {
  onclose: (() => void) | null
  destroy(): void
}
