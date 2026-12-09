/**
 * Le prochain point budget.
 *
 * Le cahier des charges fait du rythme une réponse du questionnaire, et la
 * maquette d'accueil affiche « Votre prochain point budget — Dimanche 18
 * octobre à 18 h ». Ce module calcule cette date à partir du rythme et du
 * moment préféré déclarés.
 *
 * Il ne dépend ni de React ni de Capacitor : la même fonction sert à écrire
 * la phrase à l'écran et à programmer le rappel.
 */
import type { Setup } from './types'

/** Jours de la semaine, dans l'ordre de `Date.getDay()`. */
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'] as const

/**
 * Lit un moment préféré écrit en toutes lettres.
 *
 * Le champ est libre — « Dimanche soir », « lundi matin », « samedi à 9h » —
 * parce qu'un sélecteur de jour et d'heure pour une préférence facultative
 * est hors de proportion. On en tire ce qu'on peut, et on retombe sur des
 * valeurs raisonnables pour le reste.
 */
export function lireMoment(moment: string | undefined): { jour: number | null; heure: number } {
  const texte = (moment ?? '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')

  const jour = JOURS.findIndex((nom) =>
    texte.includes(nom.normalize('NFD').replace(/\p{Diacritic}/gu, '')),
  )

  // Une heure explicite l'emporte : « samedi à 9h » vaut mieux que le défaut.
  const explicite = texte.match(/(\d{1,2})\s*h/)
  const heure = explicite
    ? Math.min(23, Number(explicite[1]))
    : texte.includes('matin')
      ? 9
      : texte.includes('midi')
        ? 12
        : texte.includes('apres-midi')
          ? 15
          : // « soir », et le défaut : la fin de journée, quand on a le temps.
            18

  return { jour: jour >= 0 ? jour : null, heure }
}

/**
 * Prochaine occurrence du point budget, à partir d'un instant donné.
 *
 * `maintenant` est un paramètre plutôt qu'un appel à l'horloge : c'est ce qui
 * rend la fonction vérifiable.
 */
export function prochainPoint(setup: Setup | undefined, maintenant = new Date()): Date | null {
  if (!setup) return null

  const { jour, heure } = lireMoment(setup.moment)
  const prochain = new Date(maintenant)
  prochain.setHours(heure, 0, 0, 0)

  switch (setup.rhythm) {
    case 'quotidien':
      // Passée l'heure du jour, c'est pour demain.
      if (prochain <= maintenant) prochain.setDate(prochain.getDate() + 1)
      return prochain

    case 'hebdomadaire': {
      // Sans jour déclaré, le dimanche : c'est le jour du point de Camille,
      // et celui où l'on a le plus de chances d'avoir un moment.
      const cible = jour ?? 0
      const ecart = (cible - prochain.getDay() + 7) % 7
      prochain.setDate(prochain.getDate() + ecart)
      if (prochain <= maintenant) prochain.setDate(prochain.getDate() + 7)
      return prochain
    }

    case 'mensuel': {
      // Le premier du mois : préparer le mois qui commence a plus de sens que
      // de clore celui qui s'achève.
      prochain.setDate(1)
      if (prochain <= maintenant) prochain.setMonth(prochain.getMonth() + 1)
      return prochain
    }

    // Un suivi ponctuel ne se programme pas : c'est son principe.
    case 'ponctuel':
    default:
      return null
  }
}

/** « Dimanche 14 décembre à 18 h », tel que la maquette l'écrit. */
export function libellePoint(date: Date): string {
  const jour = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const heure = date.getHours()
  const minutes = date.getMinutes()
  return `${jour.charAt(0).toUpperCase()}${jour.slice(1)} à ${heure} h${minutes ? ` ${minutes}` : ''}`
}
