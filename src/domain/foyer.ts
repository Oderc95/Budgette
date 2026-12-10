import type { Setup } from './types'

/**
 * Composition du foyer en toutes lettres : « 2 adultes, 1 enfant de 8 ans ».
 *
 * La maquette du cahier des charges écrit la ligne ainsi, et c'est la bonne
 * façon : un couple avec un enfant se reconnaît du premier coup d'œil, là où
 * « scope: foyer, childrenCount: 1 » ne dit rien à personne.
 */
export function compositionFoyer(setup: Setup): string {
  const adultes = setup.couple ? '2 adultes' : '1 adulte'
  if (setup.childrenCount === 0) return `${adultes}, sans enfant`
  const ages = (setup.childrenAges ?? []).filter((age) => Number.isFinite(age))
  const enfants = `${setup.childrenCount} enfant${setup.childrenCount > 1 ? 's' : ''}`
  if (ages.length === 0) return `${adultes}, ${enfants}`
  const liste = ages.length > 1 ? `${ages.slice(0, -1).join(', ')} et ${ages.at(-1)}` : String(ages[0])
  return `${adultes}, ${enfants} de ${liste} ans`
}

/**
 * Déclaration commune, au sens fiscal.
 *
 * Vivre en couple n'y suffit pas : deux concubins déclarent séparément et
 * comptent une part chacun. On ne le devine donc pas de `couple`, on le
 * demande — et à défaut de réponse, on retient la situation la plus
 * fréquente chez les couples qui tiennent un budget commun.
 */
export function declarationCommune(setup: Setup): boolean {
  if (!setup.couple) return false
  return setup.declarationCommune ?? true
}

/**
 * Parent isolé au sens de la case T.
 *
 * Réservé à qui vit seul et supporte la charge exclusive ou principale de
 * l'enfant. Vivre en couple l'exclut, quel que soit le statut. La réponse
 * par défaut est oui, parce qu'une personne seule avec un enfant à charge y
 * a droit dans la grande majorité des cas ; la garde alternée, qui ne donne
 * qu'un quart de part par enfant, est le contre-exemple à cocher.
 */
export function estParentIsole(setup: Setup): boolean {
  if (setup.couple || setup.childrenCount === 0) return false
  return setup.parentIsole ?? true
}
