/**
 * Progression d'un compte : ce qui est ouvert, ce qui reste à faire.
 *
 * Tout est déduit des données déjà présentes — aucun drapeau à tenir à jour,
 * donc aucun risque qu'un compteur dise « fait » quand la donnée dit le
 * contraire. Le fichier ne dépend pas de React : il se teste seul, comme le
 * reste de `domain/`.
 */
import type { Goal, MonthBudget, MonthKey, Profile, SavingsPocket } from './types'
import { CATEGORY_BY_ID } from './categories'

/** Sections de l'application susceptibles d'être masquées à l'arrivée. */
export type SectionId = 'accueil' | 'mois' | 'projets' | 'annee' | 'profil' | 'quetes' | 'jardin'

export interface EtatCompte {
  budgets: MonthBudget[]
  goals: Goal[]
  profile: Profile
  activeMonth: MonthKey
  /** Préférence « Afficher de petits défis », de la sixième étape d'arrivée. */
  petitsDefis?: boolean
  /**
   * Projets d'épargne ouverts.
   *
   * Obligatoire, et non facultatif : un appelant qui l'oubliait voyait le
   * troisième premier pas rester éternellement à faire, et affichait une
   * complétude en désaccord avec celle de l'accueil. C'est exactement la
   * contradiction que cette fonction existe pour empêcher — le compilateur
   * la refuse désormais.
   */
  pockets: SavingsPocket[]
}

/** Un mois est « saisi » dès qu'il porte au moins un montant non nul. */
export function moisSaisi(budget: MonthBudget | undefined): boolean {
  return Boolean(budget?.lines.some((line) => line.amount > 0))
}

export function aSaisiUnMois(budgets: MonthBudget[]): boolean {
  return budgets.some(moisSaisi)
}

export function aClotureUnMois(budgets: MonthBudget[]): boolean {
  return budgets.some((budget) => budget.closed)
}

/**
 * Sections ouvertes.
 *
 * L'arrivée ne montre que ce qui sert immédiatement : voir où l'on en est,
 * saisir, et se donner un cap. Les quêtes n'ont pas de sens tant qu'aucun
 * chiffre n'existe — elles se résolvent toutes à partir de la saisie. Le
 * jardin et la vue annuelle demandent, eux, un mois clôturé : sans cela ils
 * n'afficheraient qu'un décor vide.
 */
export function sectionsOuvertes(etat: EtatCompte): Set<SectionId> {
  const ouvertes = new Set<SectionId>(['accueil', 'mois', 'projets', 'profil'])
  if (aClotureUnMois(etat.budgets)) ouvertes.add('annee')
  /*
   * Quêtes et jardin ne figurent pas au cahier des charges : la progression
   * y tient en « encouragements » et en un interrupteur « Afficher de petits
   * défis ». Ils restent accessibles pour qui les active, mais ne font plus
   * partie des destinations par défaut.
   */
  if (etat.petitsDefis) {
    if (aSaisiUnMois(etat.budgets)) ouvertes.add('quetes')
    if (aClotureUnMois(etat.budgets)) ouvertes.add('jardin')
  }
  return ouvertes
}

/** Ce qui débloque une section, dit à l'utilisateur. */
export const CONDITION_SECTION: Partial<Record<SectionId, string>> = {
  quetes: 'Saisissez un premier montant pour ouvrir les quêtes.',
  annee: 'Clôturez un mois pour suivre votre année.',
  jardin: 'Clôturez un mois pour voir votre jardin pousser.',
}

/* ------------------------------ Premiers pas ------------------------------ */

export interface PremierPas {
  id: string
  label: string
  /** Ce que l'étape apporte, en une ligne. */
  hint: string
  icon: string
  /** Route à ouvrir quand l'utilisateur touche l'étape. */
  to: string
  fait: boolean
}

/**
 * Les quatre gestes qui font passer un compte neuf à un compte vivant.
 *
 * L'ordre est celui dans lequel ils se font naturellement : se nommer, se
 * donner un cap, saisir, clôturer. Chacun est vérifié sur les données, pas
 * sur un clic.
 */
/**
 * Les quatre gestes qui font passer un compte neuf à un compte vivant.
 *
 * L'ordre n'est pas décoratif : c'est celui d'un budget. On déclare d'abord
 * ce qui entre — sans revenu, aucun pourcentage, aucune répartition, aucun
 * reste n'a de sens. On pose ensuite ce qui sort régulièrement. On se donne
 * un cap. On arrête le mois.
 *
 * Chacun se vérifie sur les données, jamais sur un clic : une liste qui se
 * coche parce qu'on a visité un écran finit par mentir.
 */
export function premiersPas(etat: EtatCompte): PremierPas[] {
  const budget = etat.budgets.find((b) => b.month === etat.activeMonth)
  const lignesDe = (flow: string) =>
    (budget?.lines ?? []).filter((l) => l.amount > 0 && CATEGORY_BY_ID[l.categoryId]?.flow === flow)

  return [
    {
      id: 'revenus',
      label: 'Déclarez ce qui rentre',
      hint: 'Salaire, aides, revenus complémentaires. Tout part de là.',
      icon: 'TrendingUp',
      to: '/mois',
      fait: lignesDe('income').length > 0,
    },
    {
      id: 'charges',
      label: 'Posez vos charges',
      hint: 'Loyer, énergie, assurances : ce qui tombe tous les mois.',
      icon: 'CalendarDays',
      to: '/mois',
      fait: lignesDe('charge').length > 0,
    },
    {
      id: 'projet',
      label: 'Ouvrez un projet',
      hint: 'Une réserve de sécurité, pour commencer.',
      icon: 'Sprout',
      to: '/projets',
      fait: etat.pockets.length > 0,
    },
    {
      id: 'cloture',
      label: 'Clôturez votre premier mois',
      hint: 'Le bilan arrive, et votre année s’ouvre.',
      icon: 'CalendarCheck',
      to: '/mois',
      fait: aClotureUnMois(etat.budgets),
    },
  ]
}

/**
 * Complétude du compte, de 0 à 1.
 *
 * Elle reprend exactement les premiers pas : le pourcentage affiché au profil
 * et la liste affichée à l'accueil ne peuvent donc pas se contredire.
 */
export function completude(etat: EtatCompte): number {
  const pas = premiersPas(etat)
  return pas.filter((p) => p.fait).length / pas.length
}

/**
 * Vrai quand aucun projet n'est ouvert : l'onglet réclame une visite.
 *
 * Elle lisait auparavant les *objectifs*, alors que l'onglet « Projets »
 * gère des *poches d'épargne* et que l'écran des objectifs ne figure plus
 * dans la navigation. Rien de ce qu'on faisait dans l'onglet ne pouvait
 * donc éteindre la pastille : créer un projet, verser, atteindre la cible,
 * elle restait allumée à vie.
 */
export function projetManquant(etat: Pick<EtatCompte, 'pockets'>): boolean {
  return !etat.pockets.some((pocket) => !pocket.archived)
}
