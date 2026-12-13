/**
 * Modèle de domaine de Budgette.
 *
 * La segmentation reprend celle du classeur « GESTION BUDGET PERSO » :
 * revenus, charges contraintes, dettes, épargne brute, dépenses non
 * essentielles. C'est cette découpe qui donne le « reste à vivre » et le
 * « reste fin de mois », les deux chiffres que l'utilisateur regarde vraiment.
 */

/**
 * Les six postes qui composent un mois, dans l'ordre du cahier des charges.
 *
 * `Flow` garde son nom de type pour ne pas réécrire tout le code existant,
 * mais c'est bien ce que le cahier des charges appelle un « poste ».
 *
 * - `charge` : charges et échéances, ce qui tombe à date fixe.
 * - `envelope` : enveloppes de dépenses, une dotation que les dépenses du
 *   mois consomment.
 * - `provision` : une dépense à venir qu'on met de côté d'avance. Elle se
 *   distingue de l'épargne : l'épargne construit un patrimoine, la provision
 *   attend une facture connue.
 */
export type Flow = 'income' | 'charge' | 'envelope' | 'debt' | 'provision' | 'saving'

/** Teinte sémantique associée à un flux ou une catégorie. */
export type Tone = 'brand' | 'mint' | 'indigo' | 'berry' | 'amber' | 'orchid'

/**
 * Famille de catégories, telle que la planche remise avec le cahier des
 * charges les organise. Elle ne sert qu'au classement et à la recherche : un
 * poste reste rattaché à son propre flux du mois.
 */
export type Family =
  | 'revenus'
  | 'logement'
  | 'services'
  | 'alimentation'
  | 'animaux'
  | 'menage'
  | 'vetements'
  | 'sante'
  | 'assurances'
  | 'voyages'
  | 'loisirs'
  | 'cadeaux'
  | 'education'
  | 'enfants'
  | 'transport'
  | 'dettes'
  | 'epargne'
  | 'divers'
  | 'prevoyance'

export interface Category {
  id: string
  label: string
  flow: Flow
  /** Famille d'appartenance, pour le classement du sélecteur. */
  family: Family
  /** Nom d'icône lucide, résolu à l'affichage. */
  icon: string
  /** Repère pour l'utilisateur au moment de la saisie. */
  hint?: string
  /**
   * Autres mots par lesquels on cherche ce poste. Personne ne connaît par
   * cœur le nom que l'application a choisi : on tape « courses », il faut
   * trouver « Épicerie ».
   */
  aliases?: string[]
  /** Une charge fixe est reconduite automatiquement d'un mois sur l'autre. */
  recurring?: boolean
}

/** Étiquette libre, à coller sur des lignes pour croiser les catégories. */
export interface Tag {
  id: string
  label: string
  tone: Tone
}

/** Une ligne de saisie : un montant pour une catégorie, sur un mois donné. */
export interface BudgetLine {
  categoryId: string
  /**
   * Montant réellement reçu, dépensé ou mis de côté. C'est le « budget réel »
   * du cahier des charges.
   */
  amount: number
  /**
   * Montant prévu pour ce mois, saisi à l'avance dans la vue « Budget prévu ».
   *
   * Il est porté par la ligne, et non déduit d'un mois de référence : le
   * cahier des charges veut que l'utilisateur « vérifie les montants et puisse
   * ajuster leur répartition avant de commencer son suivi ». Une prévision
   * déduite ne se corrige pas.
   *
   * Absent, il n'y a pas de prévision pour cette ligne — ce n'est pas zéro.
   */
  planned?: number
  /**
   * Identité de la ligne dans son mois. Absente, c'est la catégorie qui
   * identifie — le cas courant. Une catégorie peut porter plusieurs lignes :
   * chacune reçoit alors sa propre clé.
   */
  key?: string
  /** Intitulé personnalisé, qui remplace le nom de la catégorie à l'écran. */
  label?: string
  /** Paiement matérialisé : la charge a réellement été réglée. */
  paid?: boolean
  /** Précision libre saisie par l'utilisateur (« Deliveroo x4 »). */
  note?: string
  /** Étiquettes collées sur la ligne. */
  tagIds?: string[]
  /**
   * Dépense ponctuelle : elle ne sera pas attendue le mois suivant quand ce
   * mois sert de référence.
   */
  oneOff?: boolean
}

/** Clé effective d'une ligne : la sienne, sinon sa catégorie. */
export function lineKey(line: Pick<BudgetLine, 'categoryId' | 'key'>): string {
  return line.key ?? line.categoryId
}

/**
 * Élément planifié au calendrier : une charge, une dette ou un versement
 * défini à l'avance, qui sert à préremplir les mois à venir.
 */
export interface PlannedItem {
  id: string
  label: string
  categoryId: string
  amount: number
  /** Jour du mois (1-31), pour l'affichage au calendrier. */
  day: number
  recurrence: 'monthly' | 'once'
  /** Mois visé, uniquement pour une occurrence unique. */
  month?: MonthKey
}

/** Identifiant de mois au format `AAAA-MM`. */
export type MonthKey = string

/**
 * Une opération : une dépense ou une rentrée, à sa date.
 *
 * Le cahier des charges demande de pouvoir « ajouter une opération » et de
 * « renseigner une dépense » au fil de l'eau. L'opération est un journal : le
 * montant de la ligne reste la seule source des totaux, et chaque opération
 * l'augmente d'autant. Deux registres qui additionneraient séparément
 * finiraient par diverger, et c'est toujours le plus visible qui a tort.
 */
export interface Operation {
  id: string
  /** Date ISO de l'opération. */
  date: string
  categoryId: string
  /** Ligne visée quand la catégorie en porte plusieurs. */
  key?: string
  amount: number
  label?: string
}

export interface MonthBudget {
  month: MonthKey
  lines: BudgetLine[]
  /** Journal des opérations saisies au fil du mois. */
  operations?: Operation[]
  /** Un mois clôturé est figé : il alimente l'historique et les défis. */
  closed: boolean
  closedAt?: string
  /** Ressenti déclaré à la clôture, de 1 (difficile) à 5 (serein). */
  mood?: 1 | 2 | 3 | 4 | 5
  note?: string
}

/**
 * Mouvement sur un projet : un versement, ou un retrait de la somme mise de
 * côté. Le cahier des charges demande les deux, et que le détail du projet
 * « retrouve les ajouts et les utilisations ».
 *
 * `kind` garde ses deux valeurs d'origine : les renommer n'apporterait rien
 * au code et casserait les données déjà enregistrées.
 */
export interface ProjectMovement {
  id: string
  /** Date ISO du mouvement. */
  date: string
  /** Toujours positif : c'est `kind` qui donne le sens. */
  amount: number
  kind: 'ajout' | 'utilisation'
  note?: string
}

/**
 * Un projet : la destination d'une somme mise de côté. Réserve de sécurité,
 * vacances, nouvel ordinateur.
 */
export interface SavingsPocket {
  id: string
  label: string
  icon: string
  tone: Tone
  /** Montant visé ; `null` pour un projet sans plafond (retraite). */
  target: number | null
  /**
   * Solde de départ, avant le premier mois suivi dans l'app. Les versements
   * suivants viennent des lignes d'épargne des mois et des mouvements
   * enregistrés ici : une seule addition, pas deux registres concurrents.
   */
  openingBalance: number
  /** Échéance visée, « lorsqu'une date cible est utile ». */
  deadline?: MonthKey
  /** La réserve de sécurité passe avant les autres, et le dit. */
  priority?: boolean
  /** Versements et retraits enregistrés depuis l'écran Projets. */
  movements?: ProjectMovement[]
  /**
   * Projet financé et rangé. Il garde son solde et son historique — un
   * projet archivé n'est pas un projet supprimé — mais il descend en bas de
   * la liste et ne propose plus ses actions.
   */
  archived?: boolean
}

/** Familles d'objectifs proposées à l'onboarding. */
export type GoalKind =
  | 'emergency'
  | 'debt_exit'
  | 'travel'
  | 'home'
  | 'study'
  | 'purchase'
  | 'retirement'
  | 'freedom'
  | 'car'
  | 'wedding'
  | 'baby'
  | 'moving'
  | 'celebration'
  | 'health'

export interface Goal {
  id: string
  kind: GoalKind
  label: string
  targetAmount: number
  /** Échéance visée au format `AAAA-MM`. */
  deadline: MonthKey
  /** Poche d'épargne alimentant l'objectif, si rattachée. */
  pocketId?: string
  createdAt: string
  archived?: boolean
}

/** Règle de répartition du revenu net, en pourcentages. */
export interface AllocationRule {
  /** Besoins : charges contraintes. */
  needs: number
  /** Envies : dépenses non essentielles. */
  wants: number
  /** Épargne et remboursement de dettes. */
  future: number
}

export interface Strategy {
  id: string
  name: string
  /** Une phrase qui explique le parti pris, affichée à l'utilisateur. */
  rationale: string
  rule: AllocationRule
  /** Ordre de priorité des actions du mois. */
  priorities: string[]
  /** Identifiants de défis mis en avant par cette stratégie. */
  featuredChallenges: string[]
}

/* ------------------------------ Gamification ------------------------------ */

/**
 * Rythme d'une quête. Ni quotidien ni hebdomadaire : la saisie est mensuelle,
 * elle ne peut rien attester d'une journée. `unique` désigne ce qui ne se joue
 * qu'une fois, à la découverte de l'application.
 */
export type ChallengeCadence = 'unique' | 'monthly' | 'yearly'
export type ChallengeDifficulty = 'douce' | 'moyenne' | 'costaude' | 'héroïque'

export interface Challenge {
  id: string
  title: string
  description: string
  cadence: ChallengeCadence
  difficulty: ChallengeDifficulty
  xp: number
  icon: string
  tone: Tone
  /** Objectif chiffré à atteindre (jours sans dépense, euros épargnés…). */
  target: number
  unit: string
  /** Familles d'objectifs pour lesquelles le défi est particulièrement utile. */
  suitedTo?: GoalKind[]
}

export interface ChallengeProgress {
  challengeId: string
  /** Période concernée : `2026-07-21`, `2026-W30`, `2026-07`, `2026`. */
  period: string
  value: number
  completed: boolean
  completedAt?: string
}

export type BadgeRarity = 'commun' | 'rare' | 'épique' | 'légendaire'

export interface Badge {
  id: string
  label: string
  description: string
  /** Condition en clair, affichée tant que le badge est verrouillé. */
  criteria: string
  rarity: BadgeRarity
  icon: string
  tone: Tone
  xp: number
}

export interface UnlockedBadge {
  badgeId: string
  unlockedAt: string
}

/** Palier de progression : chaque niveau franchit un état de la mascotte. */
export interface GrowthStage {
  id: string
  label: string
  /** Niveau à partir duquel le palier est atteint. */
  fromLevel: number
  blurb: string
}

export interface Streak {
  /** Série en cours, en jours consécutifs de suivi. */
  current: number
  best: number
  lastCheckIn?: string
}

/* --------------------------------- Compte --------------------------------- */

export type UserRole = 'user' | 'admin'

/**
 * Réponses au questionnaire d'arrivée, en six étapes.
 *
 * Elles ne servent pas qu'à remplir une fiche : elles décident de ce que
 * l'application met en avant. Le cahier des charges demande que la
 * configuration s'adapte « progressivement » à la situation, au rythme et
 * aux besoins déclarés.
 */
export interface Setup {
  /** Tranche d'âge, facultative. */
  ageRange?: string
  /** Budget individuel, ou budget du foyer. */
  scope: 'personnel' | 'foyer'
  /** Vie de couple déclarée : elle change le partage des charges. */
  couple?: boolean
  /**
   * Déclaration commune : mariage ou PACS.
   *
   * Distincte de `couple`, parce que deux concubins vivent en couple mais
   * déclarent séparément : une part chacun, et pas de case T.
   */
  declarationCommune?: boolean
  /**
   * Parent isolé, case T : vit seul et élève seul le ou les enfants.
   *
   * Le premier enfant vaut alors une part entière au lieu d'une demi-part.
   */
  parentIsole?: boolean
  childrenCount: number
  /**
   * Âge de chaque enfant à charge, dans l'ordre de saisie.
   *
   * Facultatif, et séparé de `childrenCount` : on peut déclarer deux enfants
   * sans dire leur âge. Quand les âges sont là, ils priment pour le calcul
   * des parts fiscales à venir et pour les rappels de rentrée scolaire.
   */
  childrenAges?: number[]
  /** Types de revenus déclarés. */
  incomeKinds: string[]
  /** Régularité des revenus : elle change tout au prévisionnel. */
  incomeStability: 'stable' | 'variable' | 'mixte'
  /** Familles de charges à suivre. */
  chargeFamilies: string[]
  /** Familles de dépenses à suivre. */
  expenseFamilies: string[]
  /** Rythme de suivi déclaré. */
  rhythm: 'quotidien' | 'hebdomadaire' | 'mensuel' | 'ponctuel'
  /** Moment préféré du point budget, facultatif (« Dimanche soir »). */
  moment?: string
  /** Ce que l'accueil met en avant. */
  presentation: 'essentiel' | 'anticipation' | 'detail'
  /** Pays, pour l'estimation de l'impôt sur le revenu. */
  country?: 'FR' | 'autre'
  /** Estimation de l'impôt sur le revenu activée. */
  taxEstimate: boolean
  /**
   * Partage des charges communes du foyer. `null` pour un budget individuel.
   */
  sharing: 'moitie' | 'prorata' | 'montant_fixe' | null
  /** Horodatage de la fin du questionnaire. */
  completedAt?: string
  /**
   * Horodatage de la première saisie des revenus et charges récurrents.
   *
   * Tant qu'il est absent, l'application s'ouvre sur cette saisie : sans
   * elle, « Mon mois » est une page blanche et rien n'a de quoi se calculer.
   */
  premiereSaisie?: string
}

export interface Profile {
  /** Pseudo unique, la poignée par laquelle les amis vous trouvent. */
  pseudo: string
  id: string
  displayName: string
  email: string
  role: UserRole
  createdAt: string
  /** Devise ISO 4217 ; l'app est pensée pour la zone euro. */
  currency: 'EUR'
  strategyId: string
  xp: number
  streak: Streak
  /** Consentements RGPD, horodatés. */
  consents: {
    termsAcceptedAt?: string
    privacyAcceptedAt?: string
    /** Version des conditions acceptée : une nouvelle version repose la question. */
    termsVersion?: string
    analyticsOptIn: boolean
  }
  /** Emblème choisi dans la liste, facultatif. */
  avatar?: string
  /**
   * Photo de profil, encodée en base64 (JPEG 256 px).
   *
   * Elle ne quitte pas l'appareil tant qu'il n'y a pas de serveur ; le jour
   * où il y en aura un, c'est une donnée personnelle à part entière et son
   * envoi devra être couvert par les CGU et la politique de confidentialité.
   */
  photo?: string
  /** Réponses au questionnaire d'arrivée. Absent, il reste à remplir. */
  setup?: Setup
}

/* ------------------------------- Social -------------------------------- */

/** Un membre du réseau, vu de l'extérieur : jamais ses montants. */
export interface Friend {
  id: string
  pseudo: string
  displayName: string
  level: number
  /** Palier de jardin, pour afficher sa plante. */
  stageIndex: number
  status: 'ami' | 'demande_envoyee' | 'demande_recue'
}

export interface GroupMember {
  id: string
  pseudo: string
  displayName: string
  role: 'admin' | 'membre'
  /** Versements déclarés au pot commun, par mois. */
  contributions: Record<MonthKey, number>
}

/** Un groupe : des membres autour d'un objectif commun. */
export interface Group {
  id: string
  name: string
  icon: string
  tone: Tone
  goalKind: GoalKind
  goalLabel: string
  targetAmount: number
  deadline: MonthKey
  createdAt: string
  members: GroupMember[]
}
