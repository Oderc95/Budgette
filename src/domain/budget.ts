import { CATEGORY_BY_ID, FLOW_ORDER } from './categories'
import type { Flow, MonthBudget, MonthKey, SavingsPocket } from './types'
import { monthsBetween } from '../lib/format'

export type FlowTotals = Record<Flow, number>

const EMPTY_TOTALS = (): FlowTotals => ({
  income: 0,
  charge: 0,
  envelope: 0,
  debt: 0,
  provision: 0,
  saving: 0,
})

/** Somme des montants réels d'un mois, ventilée par poste. */
export function totalsByFlow(budget: MonthBudget | undefined): FlowTotals {
  const totals = EMPTY_TOTALS()
  if (!budget) return totals
  for (const line of budget.lines) {
    const category = CATEGORY_BY_ID[line.categoryId]
    if (!category) continue
    totals[category.flow] += line.amount
  }
  return totals
}

/**
 * Somme des montants *prévus* d'un mois, ventilée par poste.
 *
 * Une ligne sans prévision ne compte pas : prévoir zéro et n'avoir rien prévu
 * sont deux choses différentes, et le « reste à répartir » doit le refléter.
 */
export function plannedTotalsByFlow(budget: MonthBudget | undefined): FlowTotals {
  const totals = EMPTY_TOTALS()
  if (!budget) return totals
  for (const line of budget.lines) {
    const category = CATEGORY_BY_ID[line.categoryId]
    if (!category || line.planned === undefined) continue
    totals[category.flow] += line.planned
  }
  return totals
}

/** Les cinq postes de sortie : tout ce qui n'est pas un revenu. */
export const SORTIES: Flow[] = ['charge', 'envelope', 'debt', 'provision', 'saving']

/**
 * En-tête de la vue « Budget prévu » : ce qui entre, ce qui est déjà affecté,
 * ce qui reste à placer.
 */
export function repartitionPrevue(budget: MonthBudget | undefined) {
  const prevu = plannedTotalsByFlow(budget)
  const reparti = SORTIES.reduce((total, flow) => total + prevu[flow], 0)
  return { revenus: prevu.income, reparti, resteARepartir: prevu.income - reparti }
}

/** Ventilation d'un flux par catégorie, triée du plus lourd au plus léger. */
export function breakdown(
  budget: MonthBudget | undefined,
  flow: Flow,
): { categoryId: string; label: string; amount: number; icon: string }[] {
  if (!budget) return []
  const sums = new Map<string, number>()
  for (const line of budget.lines) {
    const category = CATEGORY_BY_ID[line.categoryId]
    if (!category || category.flow !== flow || line.amount === 0) continue
    sums.set(line.categoryId, (sums.get(line.categoryId) ?? 0) + line.amount)
  }
  return [...sums.entries()]
    .map(([categoryId, amount]) => ({
      categoryId,
      amount,
      label: CATEGORY_BY_ID[categoryId].label,
      icon: CATEGORY_BY_ID[categoryId].icon,
    }))
    .sort((a, b) => b.amount - a.amount)
}

export interface MonthSummary {
  month: MonthKey
  totals: FlowTotals
  /** Revenus − charges et échéances − dettes. Ce qu'il reste pour vivre. */
  livingAllowance: number
  /**
   * Disponible à ce jour : ce qui est réellement sur le compte, d'après les
   * seuls mouvements passés — les charges pointées comme payées, les
   * versements faits, les dépenses enregistrées.
   *
   * Le cahier des charges insiste pour que ce chiffre ne soit jamais confondu
   * avec le suivant : l'un dit ce qu'on peut dépenser aujourd'hui, l'autre ce
   * qu'il restera si tout se passe comme prévu. Les afficher tous les deux
   * est une exigence, pas une option.
   */
  available: number
  /**
   * Reste estimé en fin de mois : ce qui restera une fois honoré tout ce qui
   * est encore prévu, payé ou non.
   */
  endOfMonth: number
  savingRate: number
  chargeRate: number
  debtRate: number
  envelopeRate: number
  closed: boolean
}

export function summarize(budget: MonthBudget | undefined, month: MonthKey): MonthSummary {
  const totals = totalsByFlow(budget)
  const income = totals.income
  const livingAllowance = income - totals.charge - totals.debt

  // Toutes les sorties prévues, honorées ou non.
  const endOfMonth = livingAllowance - totals.provision - totals.saving - totals.envelope

  /*
   * Les sorties déjà effectuées. Charges, dettes, provisions et épargne
   * portent un pointage : seules celles qui sont marquées comptent ici. Les
   * dépenses d'enveloppe, elles, ne s'inscrivent qu'une fois faites — les
   * compter toutes est donc exact.
   */
  const sorti = (budget?.lines ?? []).reduce((total, line) => {
    const flow = CATEGORY_BY_ID[line.categoryId]?.flow
    if (!flow || flow === 'income') return total
    if (flow === 'envelope') return total + line.amount
    return line.paid ? total + line.amount : total
  }, 0)
  const available = income - sorti

  const ratio = (value: number) => (income > 0 ? value / income : 0)

  return {
    month,
    totals,
    livingAllowance,
    available,
    endOfMonth,
    savingRate: ratio(totals.saving),
    chargeRate: ratio(totals.charge),
    debtRate: ratio(totals.debt),
    envelopeRate: ratio(totals.envelope),
    closed: budget?.closed ?? false,
  }
}

export interface HealthBreakdown {
  label: string
  score: number
  max: number
  comment: string
}

export interface HealthScore {
  total: number
  grade: 'Fragile' | 'À consolider' | 'Solide' | 'Excellent'
  parts: HealthBreakdown[]
}

/**
 * Score de santé budgétaire sur 100.
 *
 * Les seuils suivent les repères courants de l'éducation budgétaire en France
 * (charges contraintes sous 50 % du revenu, épargne d'au moins 10 %,
 * endettement sous 33 %). C'est un indicateur pédagogique, jamais un conseil
 * en investissement ni une évaluation de solvabilité.
 */
export function healthScore(summary: MonthSummary, streakDays: number): HealthScore {
  const parts: HealthBreakdown[] = []

  const savingScore = Math.min(30, Math.round((summary.savingRate / 0.2) * 30))
  parts.push({
    label: "Effort d'épargne",
    score: Math.max(0, savingScore),
    max: 30,
    comment:
      summary.savingRate >= 0.2
        ? 'Au-delà de 20 % : vous construisez vite.'
        : summary.savingRate >= 0.1
          ? 'Entre 10 et 20 % : rythme sain.'
          : 'Sous 10 % : le premier levier à travailler.',
  })

  const fixedScore =
    summary.chargeRate === 0 ? 0 : Math.max(0, Math.round(25 - Math.max(0, summary.chargeRate - 0.5) * 100))
  parts.push({
    label: 'Poids des charges fixes',
    score: Math.min(25, fixedScore),
    max: 25,
    comment:
      summary.chargeRate <= 0.5
        ? 'Sous 50 % du revenu : vous gardez de la marge de manœuvre.'
        : 'Au-delà de 50 %, chaque imprévu fait mal.',
  })

  const debtScore = Math.max(0, Math.round(20 - Math.max(0, summary.debtRate) * 60))
  parts.push({
    label: 'Charge de la dette',
    score: Math.min(20, debtScore),
    max: 20,
    comment:
      summary.debtRate === 0
        ? 'Aucune dette en cours. Le confort absolu.'
        : summary.debtRate <= 0.33
          ? 'Sous le seuil de 33 % retenu par les prêteurs.'
          : 'Au-delà de 33 % : priorité au désendettement.',
  })

  const balanceScore = summary.endOfMonth >= 0 ? 15 : Math.max(0, 15 + Math.round(summary.endOfMonth / 20))
  parts.push({
    label: 'Fin de mois',
    score: balanceScore,
    max: 15,
    comment: summary.endOfMonth >= 0 ? 'Le mois se termine dans le vert.' : 'Le mois se termine à découvert.',
  })

  const regularityScore = Math.min(10, Math.round(streakDays / 3))
  parts.push({
    label: 'Régularité du suivi',
    score: regularityScore,
    max: 10,
    comment: streakDays >= 30 ? 'Un mois de suivi sans interruption.' : 'La régularité vaut autant que le montant.',
  })

  const total = parts.reduce((sum, part) => sum + part.score, 0)
  const grade: HealthScore['grade'] =
    total >= 80 ? 'Excellent' : total >= 60 ? 'Solide' : total >= 40 ? 'À consolider' : 'Fragile'

  return { total, grade, parts }
}

/** Moyenne d'un flux sur les `n` derniers mois clôturés. */
export function averageFlow(budgets: MonthBudget[], flow: Flow, months = 3): number {
  const closed = budgets.filter((b) => b.closed).slice(-months)
  if (closed.length === 0) return 0
  const sum = closed.reduce((acc, b) => acc + totalsByFlow(b)[flow], 0)
  return sum / closed.length
}

/** Catégorie d'épargne qui alimente une poche : `pocket_x` ↔ `sav_x`. */
export function pocketCategoryId(pocketId: string): string {
  return pocketId.replace(/^pocket_/, 'sav_')
}

/**
 * Somme algébrique des mouvements d'un projet : les ajouts comptent en plus,
 * les utilisations en moins.
 */
export function movementsBalance(pocket: SavingsPocket): number {
  return (pocket.movements ?? []).reduce(
    (sum, m) => sum + (m.kind === 'ajout' ? m.amount : -m.amount),
    0,
  )
}

/**
 * Solde d'un projet : son solde de départ, plus les lignes d'épargne saisies
 * dans les mois, plus les mouvements enregistrés depuis l'écran Projets.
 *
 * Les deux sources ne se concurrencent pas, elles se complètent : le mois dit
 * ce qui a été mis de côté dans le budget, le mouvement dit ce qui a été
 * ajouté ou repris en dehors. Un seul total les additionne.
 */
export function pocketBalance(pocket: SavingsPocket, budgets: MonthBudget[]): number {
  const categoryId = pocketCategoryId(pocket.id)
  const depuisLesMois = budgets.reduce(
    (sum, budget) =>
      sum +
      budget.lines
        .filter((line) => line.categoryId === categoryId)
        .reduce((s, line) => s + line.amount, 0),
    0,
  )
  return pocket.openingBalance + depuisLesMois + movementsBalance(pocket)
}

/** Versement d'un mois donné dans une poche. */
export function pocketMonthContribution(pocket: SavingsPocket, budget: MonthBudget | undefined): number {
  if (!budget) return 0
  const categoryId = pocketCategoryId(pocket.id)
  return budget.lines.filter((l) => l.categoryId === categoryId).reduce((s, l) => s + l.amount, 0)
}

export interface GoalProjection {
  monthsRemaining: number
  monthlyEffort: number
  /** Effort mensuel rapporté au revenu disponible. */
  feasible: boolean
  shortfall: number
}

/** Effort mensuel nécessaire pour tenir une échéance. */
export function projectGoal(
  targetAmount: number,
  savedAmount: number,
  deadline: MonthKey,
  currentMonth: MonthKey,
  livingAllowance: number,
): GoalProjection {
  const monthsRemaining = Math.max(1, monthsBetween(currentMonth, deadline))
  const shortfall = Math.max(0, targetAmount - savedAmount)
  const monthlyEffort = shortfall / monthsRemaining
  return {
    monthsRemaining,
    monthlyEffort,
    shortfall,
    feasible: livingAllowance <= 0 ? false : monthlyEffort <= livingAllowance * 0.6,
  }
}

/** Sert à l'affichage des barres empilées : part de chaque flux dans le revenu. */
export function flowShares(totals: FlowTotals): { flow: Flow; share: number; amount: number }[] {
  const spend = FLOW_ORDER.filter((f) => f !== 'income')
  const base = totals.income > 0 ? totals.income : spend.reduce((sum, f) => sum + totals[f], 0) || 1
  return spend.map((flow) => ({ flow, amount: totals[flow], share: totals[flow] / base }))
}
