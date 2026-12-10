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
 * Vérifié en décembre 2026 contre la brochure pratique 2026 de la DGFiP et
 * le BOFiP : tranches indexées de 0,9 % par l'article 4 de la loi de
 * finances pour 2026. À remettre à jour chaque année, ce barème étant
 * revalorisé par chaque loi de finances.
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
 *
 * Revenus 2025, brochure pratique 2026 de la DGFiP.
 */
const PLAFOND_DEMI_PART = 1_807

/**
 * Plafond propre à la part entière du premier enfant d'un parent isolé.
 *
 * Le parent qui élève seul son enfant coche la case T : son premier enfant
 * lui vaut une part entière au lieu d'une demi-part. L'avantage procuré par
 * ces deux demi-parts n'est pas plafonné à deux fois le plafond ordinaire
 * mais à un montant propre, plus élevé. Les demi-parts suivantes retombent
 * sous le plafond ordinaire.
 *
 * Revenus 2025 : 4 262 €, soit les 4 224 € des revenus 2024 indexés de
 * 0,9 % comme le reste du barème.
 */
const PLAFOND_PARENT_ISOLE = 4_262

export interface SituationFiscale {
  /** Revenu net annuel avant abattement. */
  revenuAnnuel: number
  /**
   * Déclaration commune : mariage ou PACS, et deux parts.
   *
   * Vivre en couple ne suffit pas. Deux concubins déclarent séparément et
   * comptent une part chacun : les compter pour deux diviserait leur revenu
   * par deux et sous-estimerait l'impôt de chacun.
   */
  declarationCommune: boolean
  /** Enfants à charge. */
  enfants: number
  /**
   * Parent isolé, case T de la déclaration.
   *
   * Réservé à qui vit seul et supporte la charge exclusive ou principale de
   * l'enfant — la vie en concubinage l'exclut. La condition s'apprécie au
   * 1er janvier de l'année d'imposition.
   */
  parentIsole?: boolean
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
 * du troisième. Le parent isolé qui coche la case T compte son premier
 * enfant pour une part entière, et non pour une demi-part : une personne
 * seule avec un enfant a donc deux parts, pas une et demie.
 */
export function partsFiscales(declarationCommune: boolean, enfants: number, parentIsole = false): number {
  const base = declarationCommune ? 2 : 1
  const demiParts = Math.min(enfants, 2) * 0.5 + Math.max(0, enfants - 2)
  const caseT = parentIsole && !declarationCommune && enfants > 0 ? 0.5 : 0
  return base + demiParts + caseT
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
  const caseT = Boolean(situation.parentIsole) && !situation.declarationCommune && situation.enfants > 0
  const parts = partsFiscales(situation.declarationCommune, situation.enfants, caseT)
  const partsDuFoyer = situation.declarationCommune ? 2 : 1
  const demiPartsEnPlus = Math.round((parts - partsDuFoyer) * 2)

  /*
   * Le plafonnement se mesure par comparaison : on calcule l'impôt avec les
   * parts du foyer seul, puis avec toutes ses parts. L'écart est l'avantage
   * procuré par les enfants ; il ne peut pas dépasser le plafond.
   */
  const sansEnfants = impotBrut(revenuImposable, partsDuFoyer)
  const avecEnfants = impotBrut(revenuImposable, parts)
  const avantage = sansEnfants - avecEnfants
  /*
   * Le parent isolé plafonne à part les deux demi-parts de son premier
   * enfant ; tout le reste suit le plafond ordinaire.
   */
  const avantageMaximal = caseT
    ? PLAFOND_PARENT_ISOLE + Math.max(0, demiPartsEnPlus - 2) * PLAFOND_DEMI_PART
    : demiPartsEnPlus * PLAFOND_DEMI_PART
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
