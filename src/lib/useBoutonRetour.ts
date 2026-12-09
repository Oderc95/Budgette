import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'

/**
 * Prend en charge le bouton retour d'Android.
 *
 * Sans cela, le bouton quitte l'application où qu'on se trouve. Sur un écran
 * qui n'est pas une route — le questionnaire d'arrivée, un panneau de saisie
 * par-dessus la page — c'est brutal : on perd ce qu'on était en train de
 * faire pour un geste qui, partout ailleurs sur le téléphone, veut dire
 * « reviens en arrière ».
 *
 * Le gestionnaire reçoit le contrôle et décide. Il n'est posé que sur
 * l'application native : sur le web, le navigateur a déjà son historique.
 */
export function useBoutonRetour(actif: boolean, retour: () => void) {
  useEffect(() => {
    if (!actif || !Capacitor.isNativePlatform()) return

    /*
     * `addListener` rend une promesse : on la garde pour pouvoir retirer
     * l'écouteur. Le drapeau évite d'enregistrer un écouteur dont l'effet a
     * déjà été nettoyé — l'inscription est asynchrone, le démontage peut la
     * devancer.
     */
    let annule = false
    const inscription = App.addListener('backButton', retour)

    void inscription.then((ecouteur) => {
      if (annule) void ecouteur.remove()
    })

    return () => {
      annule = true
      void inscription.then((ecouteur) => ecouteur.remove())
    }
  }, [actif, retour])
}
