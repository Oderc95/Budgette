import type { Setup } from './types'

/**
 * Ce qu'on propose de saisir à la toute première ouverture.
 *
 * Le questionnaire a demandé quelles sortes de revenus et de charges
 * existent, pas combien elles pèsent. Cette table traduit chaque réponse en
 * lignes concrètes à chiffrer : « j'ai un salaire » devient « Salaire : ___
 * € ». Sans cette étape, l'application s'ouvrait sur un mois vide et il
 * fallait deviner par où commencer.
 *
 * Les listes sont courtes à dessein. Proposer huit lignes pour « Logement »
 * ferait abandonner avant la première ; on en propose deux ou trois, et
 * « Une autre ligne » ouvre tout le catalogue pour qui en veut plus.
 */

export const REVENUS_PROPOSES: Record<string, string[]> = {
  salaire: ['inc_salary'],
  independant: ['inc_freelance'],
  aides: ['inc_family', 'inc_apl'],
  pension: ['inc_pension'],
  locatif: ['inc_rental'],
  autres: ['inc_other'],
}

export const CHARGES_PROPOSEES: Record<string, string[]> = {
  logement: ['fix_housing', 'fix_insurance_home'],
  services: ['fix_energy', 'fix_water'],
  telecom: ['fix_internet', 'fix_phone'],
  assurances: ['fix_insurance_health', 'fix_insurance_car'],
  dettes: ['debt_consumer'],
  abonnements: ['fix_streaming'],
  impots: ['prv_property_tax'],
  autres: ['fix_other'],
}

/** Au cas où le questionnaire n'aurait rien retenu : de quoi démarrer. */
const REVENUS_DEFAUT = ['inc_salary']
const CHARGES_DEFAUT = ['fix_housing', 'fix_energy']

/** Déduplique en gardant l'ordre de la première apparition. */
function unique(ids: string[]): string[] {
  return [...new Set(ids)]
}

/** Les lignes de revenus à chiffrer, d'après les réponses au questionnaire. */
export function revenusAmorce(setup: Setup | undefined): string[] {
  const ids = (setup?.incomeKinds ?? []).flatMap((kind) => REVENUS_PROPOSES[kind] ?? [])
  return unique(ids.length > 0 ? ids : REVENUS_DEFAUT)
}

/** Les lignes de charges à chiffrer, d'après les réponses au questionnaire. */
export function chargesAmorce(setup: Setup | undefined): string[] {
  const ids = (setup?.chargeFamilies ?? []).flatMap((famille) => CHARGES_PROPOSEES[famille] ?? [])
  return unique(ids.length > 0 ? ids : CHARGES_DEFAUT)
}
