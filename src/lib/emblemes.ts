import type { Tone } from '../domain/types'

/**
 * Emblèmes de profil.
 *
 * Le cahier des charges prévoit un avatar « facultatif ». Plutôt que de
 * demander un fichier — un téléversement à stocker, à redimensionner et à
 * modérer pour une image de quarante pixels —, on propose une poignée
 * d'emblèmes. Le choix est immédiat, rien ne quitte l'appareil, et le
 * résultat reste lisible dans les deux thèmes.
 *
 * La liste vit à part du composant : un fichier qui exporte à la fois des
 * composants et des constantes perd le rechargement à chaud.
 */
export const EMBLEMES: { id: string; icon: string; tone: Tone }[] = [
  { id: 'pousse', icon: 'Sprout', tone: 'mint' },
  { id: 'fleur', icon: 'Flower2', tone: 'orchid' },
  { id: 'feuille', icon: 'Leaf', tone: 'mint' },
  { id: 'soleil', icon: 'Sun', tone: 'amber' },
  { id: 'montagne', icon: 'Mountain', tone: 'indigo' },
  { id: 'oiseau', icon: 'Bird', tone: 'indigo' },
  { id: 'etoile', icon: 'Sparkles', tone: 'amber' },
  { id: 'coeur', icon: 'HeartPulse', tone: 'berry' },
]

export const EMBLEME_BY_ID = Object.fromEntries(EMBLEMES.map((e) => [e.id, e]))
