/**
 * Garde visible le champ en cours de saisie quand le clavier s'ouvre.
 *
 * Sur téléphone, le clavier recouvre la moitié basse de l'écran. Un champ
 * situé dans cette moitié disparaît à l'instant où l'on commence à écrire :
 * on tape à l'aveugle, sans voir ni ce qu'on saisit ni la ligne concernée.
 *
 * Deux mécanismes, parce qu'aucun ne suffit seul :
 *
 * - `visualViewport` dit où s'arrête la partie réellement visible de la page.
 *   C'est la seule source fiable pour savoir si le clavier est ouvert, et
 *   jusqu'où il monte. Tous les navigateurs mobiles actuels la fournissent.
 * - Un délai après la mise au point : le clavier s'anime, et la hauteur
 *   visible met quelques centaines de millisecondes à se stabiliser. Défiler
 *   immédiatement replacerait le champ là où le clavier va venir.
 */

/** Marge au-dessus du clavier, pour que la ligne respire. */
const MARGE = 16

/** Le champ est-il masqué par le clavier, ou trop près de son bord ? */
function estMasque(element: Element): boolean {
  const vue = window.visualViewport
  if (!vue) return false
  const rect = element.getBoundingClientRect()
  // `offsetTop` compte le décalage quand la page elle-même est remontée.
  const basVisible = vue.offsetTop + vue.height
  return rect.bottom + MARGE > basVisible || rect.top < vue.offsetTop
}

/**
 * Installe la surveillance. Rend la fonction de retrait.
 *
 * L'écoute porte sur `focusin`, qui remonte depuis les champs : un seul
 * écouteur sur le document suffit, quels que soient les écrans montés.
 */
export function garderLeChampVisible(): () => void {
  if (typeof window === 'undefined' || !window.visualViewport) return () => {}

  let minuterie: number | undefined

  const surMiseAuPoint = (evenement: FocusEvent) => {
    const cible = evenement.target
    if (!(cible instanceof HTMLElement)) return
    if (!cible.matches('input, textarea, select')) return

    window.clearTimeout(minuterie)
    // Le temps que le clavier finisse de monter.
    minuterie = window.setTimeout(() => {
      if (!document.contains(cible) || !estMasque(cible)) return
      cible.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }, 350)
  }

  /*
   * Le clavier peut aussi s'ouvrir, se fermer ou changer de hauteur sans
   * nouvelle mise au point — suggestions, clavier emoji, rotation. On
   * revérifie alors le champ actif.
   */
  const surRedimensionnement = () => {
    const actif = document.activeElement
    if (!(actif instanceof HTMLElement)) return
    if (!actif.matches('input, textarea, select')) return
    if (!estMasque(actif)) return
    actif.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  document.addEventListener('focusin', surMiseAuPoint)
  window.visualViewport.addEventListener('resize', surRedimensionnement)

  return () => {
    window.clearTimeout(minuterie)
    document.removeEventListener('focusin', surMiseAuPoint)
    window.visualViewport?.removeEventListener('resize', surRedimensionnement)
  }
}
