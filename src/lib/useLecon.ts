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
    const minuteur = setTimeout(() => ouvrirLecon(id), 450)
    return () => clearTimeout(minuteur)
  }, [id, quand, vue, occupe, ouvrirLecon])
}
