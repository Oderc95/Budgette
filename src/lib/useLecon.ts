import { useEffect } from 'react'
import { useApp } from '../store/useApp'

/**
 * Déclenche une leçon quand une condition devient vraie.
 *
 * L'attente d'une image laisse à l'écran le temps de se poser : on éclaire
 * un élément, encore faut-il qu'il soit dessiné et à sa place définitive.
 */
export function useLecon(id: string, quand: boolean) {
  const ouvrirLecon = useApp((s) => s.ouvrirLecon)
  const vue = useApp((s) => s.leconsVues.includes(id))
  /*
   * La leçon en cours fait partie des dépendances : sans elle, une leçon
   * due mais refusée parce qu'une autre occupait l'écran ne retentait
   * jamais sa chance, et il fallait changer d'écran pour la voir.
   */
  const occupe = useApp((s) => s.leconEnCours !== null)

  useEffect(() => {
    if (!quand || vue || occupe) return
    let minuteur: number

    /*
     * Une leçon éclaire un élément de la page. Si une fenêtre modale occupe
     * l'écran, cet élément est derrière elle : le trou de lumière se
     * découpe alors sur la modale, au hasard de la position, et donne
     * l'impression d'un affichage cassé. On attend donc que la fenêtre soit
     * refermée plutôt que de renoncer — la leçon reste due.
     */
    const essayer = () => {
      if (document.querySelector('[role="dialog"]')) {
        minuteur = window.setTimeout(essayer, 600)
        return
      }
      ouvrirLecon(id)
    }

    minuteur = window.setTimeout(essayer, 450)
    return () => window.clearTimeout(minuteur)
  }, [id, quand, vue, occupe, ouvrirLecon])
}
