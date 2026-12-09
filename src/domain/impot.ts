/**
 * Estimation de l'impôt sur le revenu — France.
 *
 * Le cahier des charges demande « une estimation de l'impôt sur le revenu si
 * l'utilisateur se trouve en France ». Le mot compte : **une estimation**.
 * Ce module applique le barème progressif à un revenu déclaré, et s'arrête
 * là. Il ignore délibérément tout ce qui fait la vraie déclaration — crédits
 * et réductions d'impôt, revenus fonciers, plus-values, pensions versées,
 * frais réels, décote, contribution exceptionnelle sur les hauts revenus.
 *
 * Il ne remplace donc pas le simulateur officiel, et l'interface doit le dire
 * partout où le chiffre s'affiche. Une estimation prise pour un calcul est
 * pire qu'une absence d'estimation : elle fait prendre des décisions.
 */

/**
 * Barème progressif, revenus 2025 déclarés en 2026, par part de quotient
 * familial.
 *
 * Relevé en décembre 2026 sur des sources privées concordantes, non sur le
 * Journal officiel. À confirmer sur impots.gouv.fr avant tout usage qui
 * dépasserait l'ordre de grandeur — et à remettre à jour chaque année, ce
 * barème étant revalorisé par la loi de finances.
 */
export const BAREME = [
  { jusqua: 11_600, taux: 0 },
  { jusqua: 29_579, taux: 0.11 },
  { jusqua: 84_577, taux: 0.3 },
  { jusqua: 181_917, taux: 0.41 },
  { jusqua: Infinity, taux: 0.45 },
] as const

/** Abattement forfaitaire pour frais professionnels, sur les salaires. */
const ABATTEMENT = 0.1

/**
 * Plafond de l'avantage procuré par chaque demi-part supplémentaire au-delà
 * des parts du foyer lui-même. Sans lui, un foyer aisé verrait ses enfants
 * effacer son impôt.
 */
const PLAFOND_DEMI_PART = 1_807

export interface SituationFiscale {
  /** Revenu net annuel avant abattement. */
  revenuAnnuel: number
  /** Un couple compte deux parts, une personne seule une seule. */
  couple: boolean
  /** Enfants à charge. */
  enfants: number
}

export interface EstimationImpot {
  /** Revenu retenu après abattement forfaitaire. */
  revenuImposable: number
  parts: number
  /** Impôt dû après plafonnement du quotient familial. */
  impot: number
  /** Taux moyen réellement supporté, sur le revenu imposable. */
  tauxMoyen: number
  /** Tranche marginale : le taux du prochain euro gagné. */
  tauxMarginal: number
  /** Ce que le plafonnement a repris au foyer. Zéro quand il ne joue pas. */
  plafonnementApplique: number
}

/**
 * Parts du quotient familial.
 *
 * Une demi-part par enfant pour les deux premiers, une part entière à partir
 * du troisième. Le cas du parent isolé n'est pas traité : le questionnaire ne
 * demande pas la situation matrimoniale, et deviner serait pire que ne rien
 * dire.
 */
export function partsFiscales(couple: boolean, enfants: number): number {
  const base = couple ? 2 : 1
  const demiParts = Math.min(enfants, 2) * 0.5 + Math.max(0, enfants - 2)
  return base + demiParts
}

/** Impôt dû sur un revenu, pour un nombre de parts donné. */
function impotBrut(revenuImposable: number, parts: number): number {
  const parPart = revenuImposable / parts
  let impot = 0
  let plancher = 0
  for (const tranche of BAREME) {
    if (parPart <= plancher) break
    const assiette = Math.min(parPart, tranche.jusqua) - plancher
    impot += assiette * tranche.taux
    plancher = tranche.jusqua
  }
  return impot * parts
}

/** Taux de la tranche atteinte par le dernier euro. */
function tauxMarginal(revenuImposable: number, parts: number): number {
  const parPart = revenuImposable / parts
  return BAREME.find((tranche) => parPart <= tranche.jusqua)?.taux ?? BAREME[BAREME.length - 1].taux
}

export function estimerImpot(situation: SituationFiscale): EstimationImpot {
  const revenuImposable = Math.max(0, Math.round(situation.revenuAnnuel * (1 - ABATTEMENT)))
  const parts = partsFiscales(situation.couple, situation.enfants)
  const partsDuFoyer = situation.couple ? 2 : 1
  const demiPartsEnPlus = (parts - partsDuFoyer) * 2

  /*
   * Le plafonnement se mesure par comparaison : on calcule l'impôt avec les
   * parts du foyer seul, puis avec toutes ses parts. L'écart est l'avantage
   * procuré par les enfants ; il ne peut pas dépasser le plafond.
   */
  const sansEnfants = impotBrut(revenuImposable, partsDuFoyer)
  const avecEnfants = impotBrut(revenuImposable, parts)
  const avantage = sansEnfants - avecEnfants
  const avantageMaximal = demiPartsEnPlus * PLAFOND_DEMI_PART
  const plafonnementApplique = Math.max(0, avantage - avantageMaximal)

  const impot = Math.max(0, Math.round(avecEnfants + plafonnementApplique))

  return {
    revenuImposable,
    parts,
    impot,
    tauxMoyen: revenuImposable > 0 ? impot / revenuImposable : 0,
    tauxMarginal: tauxMarginal(revenuImposable, parts),
    plafonnementApplique: Math.round(plafonnementApplique),
  }
}
