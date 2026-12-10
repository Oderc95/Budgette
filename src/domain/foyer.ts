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
