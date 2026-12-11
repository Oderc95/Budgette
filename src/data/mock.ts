import type {
  Friend,
  Goal,
  Group,
  PlannedItem,
  MonthBudget,
  Profile,
  SavingsPocket,
  Tag,
  UnlockedBadge,
} from '../domain/types'
import { CATEGORY_BY_ID } from '../domain/categories'

/**
 * Jeu de démonstration — entièrement fictif.
 *
 * Le profil est celui de Camille Roussel, 31 ans, graphiste salariée à Nantes,
 * seule en T2. Les ordres de grandeur sont ceux d'un salaire net de 2 480 €
 * porté à 2 560 € en juin, avec un loyer de 745 € : rien n'est repris d'un
 * relevé réel, et aucune donnée identifiante ne figure ici.
 *
 * Les huit mois racontent une trajectoire lisible, parce que c'est elle que
 * l'interface doit savoir montrer :
 *
 *   janvier   découvert hérité des fêtes, aucune épargne
 *   mars      dernier remboursement du découvert
 *   mai       430 € de soins dentaires : le mois qui fait mal
 *   juin      augmentation, et l'épargne passe la barre des 10 %
 *   juillet   vacances en Bretagne, et dernière mensualité du crédit conso
 *   août      premier mois sans aucune dette, en cours de saisie
 *
 * La cohérence de l'ensemble est vérifiée par `scripts/verifier-donnees.mjs` :
 * versements des poches contre lignes d'épargne des mois, avancement des
 * objectifs contre solde des poches, XP contre niveau et palier annoncés.
 */

type Row = Record<string, number>

const MONTHS: { month: string; closed: boolean; mood: 1 | 2 | 3 | 4 | 5; rows: Row }[] = [
  {
    // Découvert hérité des fêtes, régularisation d'électricité : le seul mois
    // qui se termine dans le rouge, et celui qui rend le suivant remarquable.
    month: '2026-01',
    closed: true,
    mood: 2,
    rows: {
      inc_salary: 2480,
      fix_housing: 745, fix_energy: 118, fix_water: 18, fix_internet: 31, fix_phone: 19,
      fix_transport: 39, fix_insurance_home: 14, fix_insurance_health: 42,
      fix_groceries: 362, fix_bank_fees: 9, fix_other: 60,
      debt_consumer: 96, debt_overdraft: 120,
      dis_restaurant: 168, dis_delivery: 122, dis_shopping: 209, env_cinema: 76,
      dis_subscriptions: 59, dis_cash: 170, dis_other: 88,
    },
  },
  {
    month: '2026-02',
    closed: true,
    mood: 3,
    rows: {
      inc_salary: 2480,
      fix_housing: 745, fix_energy: 103, fix_water: 18, fix_internet: 31, fix_phone: 19,
      fix_transport: 39, fix_insurance_home: 14, fix_insurance_health: 42,
      fix_groceries: 342, fix_bank_fees: 6,
      debt_consumer: 96, debt_overdraft: 120,
      sav_emergency: 40,
      dis_restaurant: 152, dis_delivery: 103, dis_shopping: 126, env_cinema: 68,
      dis_subscriptions: 47, dis_cash: 145, env_birthdays: 78, dis_other: 86,
    },
  },
  {
    // Dernier remboursement du découvert : le poste disparaît ensuite.
    month: '2026-03',
    closed: true,
    mood: 3,
    rows: {
      inc_salary: 2480, inc_refunds: 74,
      fix_housing: 745, fix_energy: 96, fix_water: 18, fix_internet: 31, fix_phone: 19,
      fix_transport: 39, fix_insurance_home: 14, fix_insurance_health: 42,
      fix_groceries: 330, fix_bank_fees: 2, fix_other: 66,
      debt_consumer: 96, debt_overdraft: 60,
      sav_emergency: 90,
      dis_restaurant: 136, dis_delivery: 87, dis_shopping: 85, env_cinema: 66,
      dis_subscriptions: 39, dis_cash: 118, env_lodging: 150, dis_other: 92,
    },
  },
  {
    month: '2026-04',
    closed: true,
    mood: 4,
    rows: {
      inc_salary: 2480, inc_other: 220,
      fix_housing: 745, fix_energy: 71, fix_water: 18, fix_internet: 31, fix_phone: 19,
      fix_transport: 39, fix_insurance_home: 14, fix_insurance_health: 42,
      fix_groceries: 318, fix_other: 60,
      debt_consumer: 96,
      sav_emergency: 150, sav_home: 100,
      dis_restaurant: 130, dis_delivery: 66, dis_shopping: 104, env_cinema: 75,
      dis_subscriptions: 31, dis_cash: 96, env_lodging: 100, env_birthdays: 95, dis_other: 90,
    },
  },
  {
    month: '2026-05',
    closed: true,
    mood: 2,
    rows: {
      inc_salary: 2480, inc_refunds: 118,
      fix_housing: 745, fix_energy: 74, fix_water: 18, fix_internet: 31, fix_phone: 19,
      fix_transport: 39, fix_insurance_home: 14, fix_insurance_health: 42,
      fix_groceries: 357,
      // 430 € de soins dentaires laissés à charge : l'épargne saute ce mois-ci.
      fix_other: 430,
      debt_consumer: 96,
      dis_restaurant: 118, dis_delivery: 77, dis_shopping: 58, env_cinema: 54,
      dis_subscriptions: 41, dis_cash: 82, env_lodging: 120, env_birthdays: 55, dis_other: 88,
    },
  },
  {
    // Augmentation, et premier mois au-dessus de 10 % d'épargne.
    month: '2026-06',
    closed: true,
    mood: 4,
    rows: {
      inc_salary: 2560,
      fix_housing: 745, fix_energy: 58, fix_water: 18, fix_internet: 31, fix_phone: 19,
      fix_transport: 39, fix_insurance_home: 14, fix_insurance_health: 42,
      fix_groceries: 307,
      debt_consumer: 96,
      sav_emergency: 180, sav_home: 150,
      dis_restaurant: 124, dis_delivery: 58, dis_shopping: 83, env_cinema: 90,
      dis_subscriptions: 24, dis_cash: 70, env_lodging: 100, env_birthdays: 50, dis_other: 82,
    },
  },
  {
    // Une semaine en Bretagne, et la dernière mensualité du crédit conso.
    month: '2026-07',
    closed: true,
    mood: 3,
    rows: {
      inc_salary: 2560, inc_refunds: 62,
      fix_housing: 745, fix_energy: 52, fix_water: 18, fix_internet: 31, fix_phone: 19,
      fix_transport: 39, fix_insurance_home: 14, fix_insurance_health: 42,
      fix_groceries: 268,
      debt_consumer: 96,
      sav_emergency: 100, sav_home: 100,
      env_lodging: 380, dis_restaurant: 152, dis_delivery: 64, dis_shopping: 88,
      env_cinema: 92, dis_subscriptions: 24, dis_cash: 86, env_birthdays: 70, dis_other: 87,
    },
  },
  {
    // Mois en cours au 21 août : partiellement saisi, et sans aucune dette.
    // La marge encore disponible couvre les dix derniers jours du mois.
    month: '2026-08',
    closed: false,
    mood: 4,
    rows: {
      // 55 € restaient fin juillet : ils se reportent en tête des revenus.
      inc_carryover: 55,
      inc_salary: 2560,
      fix_housing: 745, fix_energy: 49, fix_water: 18, fix_internet: 31, fix_phone: 19,
      fix_transport: 39, fix_insurance_home: 14, fix_insurance_health: 42,
      fix_groceries: 280,
      sav_emergency: 200, sav_home: 160,
      dis_restaurant: 130, dis_delivery: 32, dis_shopping: 82, env_cinema: 85,
      dis_subscriptions: 34, dis_cash: 45, env_birthdays: 35,
    },
  },
]

/** Étiquettes de Camille : des transversales qui croisent les catégories. */
export const MOCK_TAGS: Tag[] = [
  { id: 'tag_sante', label: 'Santé', tone: 'mint' },
  { id: 'tag_bretagne', label: 'Bretagne 2026', tone: 'indigo' },
  { id: 'tag_teletravail', label: 'Télétravail', tone: 'amber' },
]

/**
 * Retouches de lignes : étiquettes et dépenses ponctuelles. Les montants
 * restent dans MONTHS ; ici on ne pose que ce qui ne se somme pas.
 */
const LINE_DETAILS: Record<string, Record<string, { tagIds?: string[]; oneOff?: boolean; note?: string }>> = {
  '2026-05': {
    // Les soins dentaires : ponctuels par nature, et étiquetés Santé.
    fix_other: { oneOff: true, tagIds: ['tag_sante'], note: 'Couronne dentaire' },
  },
  '2026-07': {
    env_lodging: { oneOff: true, tagIds: ['tag_bretagne'], note: 'Location + train' },
    dis_restaurant: { tagIds: ['tag_bretagne'] },
  },
  '2026-08': {
    fix_internet: { tagIds: ['tag_teletravail'] },
  },
}

/**
 * Montant prévu d'une ligne de démonstration.
 *
 * Le jeu de données ne portait que des montants réels : la vue « Budget
 * prévu » s'ouvrait donc vide, et la comparaison prévu / réel n'avait rien à
 * comparer. La prévision est reconstituée à partir du réel, arrondie à la
 * dizaine comme on prévoit vraiment — personne ne budgète 168 € de
 * restaurants, on budgète 170 €.
 *
 * L'écart est voulu : c'est lui qui donne sa matière à la comparaison. Les
 * charges tombent juste, parce qu'on connaît son loyer ; les enveloppes
 * dérapent un peu, parce que c'est leur nature.
 */
function prevuDe(categoryId: string, amount: number, index: number): number {
  const flow = CATEGORY_BY_ID[categoryId]?.flow
  if (flow === 'charge' || flow === 'debt' || flow === 'saving') return amount
  // Une variation stable d'un mois sur l'autre : le jeu de démonstration doit
  // être identique à chaque chargement, sinon les captures ne valent rien.
  const ecart = [0, 10, -10, 20, -20, 10][index % 6]
  return Math.max(10, Math.round((amount + ecart) / 10) * 10)
}

/**
 * Une ligne est-elle pointée comme payée ?
 *
 * Ne concerne que les postes qui se pointent — charges, dettes, épargne,
 * provisions. Les revenus et les enveloppes ne portent pas de pointage : un
 * revenu saisi est un revenu reçu, une dépense d'enveloppe est déjà faite.
 */
function estPointe(categoryId: string, closed: boolean, index: number): boolean | undefined {
  const flow = CATEGORY_BY_ID[categoryId]?.flow
  if (flow !== 'charge' && flow !== 'debt' && flow !== 'saving' && flow !== 'provision') return undefined
  // Dans le mois en cours, deux lignes sur trois sont déjà prélevées.
  return closed || index % 3 !== 2
}

export const MOCK_BUDGETS: MonthBudget[] = MONTHS.map(({ month, closed, mood, rows }, moisIndex) => ({
  month,
  closed,
  closedAt: closed ? `${month}-28T20:00:00.000Z` : undefined,
  mood,
  lines: Object.entries(rows)
    .filter(([, amount]) => amount > 0)
    .map(([categoryId, amount], index) => ({
      categoryId,
      amount,
      planned:
        // Le report de fin de mois ne se prévoit pas : il est écrit par la
        // clôture du mois précédent.
        categoryId === 'inc_carryover' ? undefined : prevuDe(categoryId, amount, moisIndex + index),
      /*
       * Pointage des paiements. Sans lui, « charges payées » et « disponible
       * à ce jour » resteraient à zéro sur tout le jeu de démonstration : ces
       * deux chiffres ne comptent que ce qui est réellement passé.
       *
       * Un mois clôturé a tout réglé, par définition. Le mois en cours est à
       * mi-parcours : les prélèvements du début de mois sont passés, le reste
       * attend. C'est ce qui donne un « à payer » non nul à l'écran.
       */
      paid: estPointe(categoryId, closed, index),
      ...LINE_DETAILS[month]?.[categoryId],
    })),
}))

/**
 * Poches d'épargne. Leur solde se calcule depuis les lignes `sav_*` des mois :
 * ce que Camille met de côté dans « Mon mois » EST le versement, il n'existe
 * aucun registre séparé qui pourrait diverger.
 */
export const MOCK_POCKETS: SavingsPocket[] = [
  {
    id: 'pocket_emergency',
    label: 'Réserve de sécurité',
    // La réserve passe avant les autres projets, et le dit à l'écran.
    priority: true,
    icon: 'Umbrella',
    tone: 'mint',
    target: 3800,
    openingBalance: 0,
  },
  {
    id: 'pocket_home',
    label: 'Apport premier achat',
    icon: 'HousePlus',
    tone: 'indigo',
    target: 12000,
    openingBalance: 0,
    deadline: '2029-06',
  },
  {
    // Poche ouverte mais jamais alimentée : l'interface doit savoir le montrer.
    id: 'pocket_travel',
    label: 'Vacances',
    icon: 'Plane',
    tone: 'orchid',
    target: 900,
    openingBalance: 0,
    deadline: '2027-06',
    // Un ajout hors budget mensuel, et une reprise : le détail du projet doit
    // savoir afficher les deux sens.
    movements: [
      { id: 'mv_1', date: '2026-05-18T10:00:00.000Z', amount: 150, kind: 'ajout', note: 'Remboursement mutuelle' },
      { id: 'mv_2', date: '2026-07-02T09:30:00.000Z', amount: 60, kind: 'utilisation', note: 'Acompte camping' },
    ],
  },
]

export const MOCK_GOALS: Goal[] = [
  {
    id: 'goal_1',
    kind: 'emergency',
    label: 'Trois mois de charges devant moi',
    targetAmount: 3800,
    deadline: '2027-09',
    pocketId: 'pocket_emergency',
    createdAt: '2026-02-03T19:20:00.000Z',
  },
  {
    id: 'goal_2',
    kind: 'home',
    label: "Apport pour un premier appartement",
    targetAmount: 12000,
    deadline: '2029-06',
    pocketId: 'pocket_home',
    createdAt: '2026-04-06T21:05:00.000Z',
  },
]

export const MOCK_PROFILE: Profile = {
  id: 'usr_demo',
  pseudo: 'camille.r',
  displayName: 'Camille',
  email: 'camille@budgette.app',
  role: 'admin',
  createdAt: '2026-01-05T18:40:00.000Z',
  currency: 'EUR',
  // Les Fondations : construire l'apport sans entamer le fonds d'urgence.
  strategyId: 'fondations',
  xp: 10640,
  // La série s'est interrompue pendant les vacances de juillet, d'où un record
  // supérieur à la série en cours.
  streak: { current: 18, best: 34, lastCheckIn: '2026-08-21' },
  consents: {
    termsAcceptedAt: '2026-01-05T18:40:00.000Z',
    privacyAcceptedAt: '2026-01-05T18:40:00.000Z',
    analyticsOptIn: false,
  },
  /*
   * Configuration de Camille, telle que le questionnaire d'arrivée l'aurait
   * enregistrée. Sans elle, le compte de démonstration afficherait « compléter
   * mon profil » — et la synthèse du profil, que ce compte existe pour
   * montrer, resterait invisible.
   */
  setup: {
    ageRange: '26-39 ans',
    scope: 'foyer',
    couple: true,
    childrenCount: 2,
    childrenAges: [8, 12],
    incomeKinds: ['salaire', 'independant'],
    incomeStability: 'mixte',
    chargeFamilies: ['logement', 'services', 'telecom', 'assurances'],
    expenseFamilies: ['alimentation', 'transport', 'loisirs', 'education'],
    rhythm: 'hebdomadaire',
    moment: 'Dimanche soir',
    presentation: 'anticipation',
    country: 'FR',
    taxEstimate: true,
    sharing: 'prorata',
    completedAt: '2026-01-05T18:52:00.000Z',
    premiereSaisie: '2026-01-05T18:58:00.000Z',
  },
}

export const MOCK_UNLOCKED: UnlockedBadge[] = [
  { badgeId: 'first_step', unlockedAt: '2026-01-31T20:10:00.000Z' },
  { badgeId: 'streak_7', unlockedAt: '2026-02-09T08:05:00.000Z' },
  { badgeId: 'green_month', unlockedAt: '2026-02-28T21:30:00.000Z' },
  { badgeId: 'streak_30', unlockedAt: '2026-03-14T08:00:00.000Z' },
  { badgeId: 'sub_slayer', unlockedAt: '2026-06-12T22:15:00.000Z' },
  { badgeId: 'saver_10', unlockedAt: '2026-06-30T19:45:00.000Z' },
  { badgeId: 'debt_zero', unlockedAt: '2026-07-31T20:00:00.000Z' },
]

/** Défis déjà validés sur la période en cours, pour la démonstration. */
/**
 * Registre des quêtes créditées.
 *
 * Il est vide par construction : les quêtes ne se cochent plus, elles se
 * mesurent sur les mois saisis. `syncQuetes` remplit ce registre au premier
 * lancement, en créditant d'un coup ce que le jeu de démonstration a déjà
 * mérité. Y poser des valeurs à la main ne ferait que risquer la
 * contradiction avec les chiffres.
 */
export const MOCK_CHALLENGE_PROGRESS: never[] = []

/**
 * Le calendrier de Camille : ce qu'elle sait déjà devoir payer ou verser.
 * Ces éléments préremplissent les mois à venir.
 */
export const MOCK_PLANNED: PlannedItem[] = [
  { id: 'plan_1', label: 'Loyer', categoryId: 'fix_housing', amount: 745, day: 2, recurrence: 'monthly' },
  { id: 'plan_2', label: 'Versement fonds d’urgence', categoryId: 'sav_emergency', amount: 200, day: 3, recurrence: 'monthly' },
  { id: 'plan_3', label: 'Anniversaire de maman', categoryId: 'env_birthdays', amount: 45, day: 12, recurrence: 'once', month: '2026-10' },
  { id: 'plan_4', label: 'Assurance habitation (échéance annuelle)', categoryId: 'fix_insurance_home', amount: 168, day: 5, recurrence: 'once', month: '2026-11' },
]

/* ------------------------------- Social -------------------------------- */

/**
 * Le réseau de Camille. Les niveaux et paliers sont visibles entre amis ;
 * jamais les montants — le jardin se partage, pas le relevé.
 */
export const MOCK_FRIENDS: Friend[] = [
  { id: 'usr_2', pseudo: 'jonas.brk', displayName: 'Jonas', level: 19, stageIndex: 4, status: 'ami' },
  { id: 'usr_3', pseudo: 'farida-v', displayName: 'Farida', level: 7, stageIndex: 2, status: 'ami' },
  { id: 'usr_4', pseudo: 'elio.mzt', displayName: 'Elio', level: 24, stageIndex: 5, status: 'ami' },
  { id: 'usr_6', pseudo: 'anouk_dl', displayName: 'Anouk', level: 5, stageIndex: 1, status: 'demande_recue' },
]

/** Annuaire de recherche : les comptes qui ne sont pas encore des amis. */
export const MOCK_DIRECTORY: Friend[] = [
  { id: 'usr_5', pseudo: 'wassim.k', displayName: 'Wassim', level: 2, stageIndex: 0, status: 'demande_envoyee' },
  { id: 'usr_7', pseudo: 'lea.plnt', displayName: 'Léa', level: 11, stageIndex: 3, status: 'ami' },
  { id: 'usr_8', pseudo: 'marco.bgt', displayName: 'Marco', level: 31, stageIndex: 6, status: 'ami' },
  { id: 'usr_9', pseudo: 'sonia.eco', displayName: 'Sonia', level: 15, stageIndex: 4, status: 'ami' },
].map((f) => ({ ...f, status: f.id === 'usr_5' ? ('demande_envoyee' as const) : ('ami' as const) }))

export const MOCK_GROUPS: Group[] = [
  {
    // Camille administre celui-ci : elle peut configurer l'objectif.
    id: 'grp_rome',
    name: 'Cap sur Rome',
    icon: 'Plane',
    tone: 'indigo',
    goalKind: 'travel',
    goalLabel: 'Quatre jours à Rome à trois',
    targetAmount: 1800,
    deadline: '2027-05',
    createdAt: '2026-06-14T19:30:00.000Z',
    members: [
      { id: 'usr_demo', pseudo: 'camille.r', displayName: 'Camille', role: 'admin', contributions: { '2026-06': 40, '2026-07': 40, '2026-08': 50 } },
      { id: 'usr_2', pseudo: 'jonas.brk', displayName: 'Jonas', role: 'membre', contributions: { '2026-06': 60, '2026-07': 60, '2026-08': 60 } },
      { id: 'usr_3', pseudo: 'farida-v', displayName: 'Farida', role: 'membre', contributions: { '2026-07': 35, '2026-08': 35 } },
    ],
  },
  {
    // Ici Camille est simple membre : Elio décide, elle contribue.
    id: 'grp_noel',
    name: 'Noël des Roussel',
    icon: 'Gift',
    tone: 'berry',
    goalKind: 'celebration',
    goalLabel: 'La cagnotte cadeaux de la famille',
    targetAmount: 400,
    deadline: '2026-12',
    createdAt: '2026-03-02T10:00:00.000Z',
    members: [
      { id: 'usr_4', pseudo: 'elio.mzt', displayName: 'Elio', role: 'admin', contributions: { '2026-04': 30, '2026-05': 30, '2026-06': 30, '2026-07': 30, '2026-08': 30 } },
      { id: 'usr_demo', pseudo: 'camille.r', displayName: 'Camille', role: 'membre', contributions: { '2026-06': 20, '2026-07': 20, '2026-08': 20 } },
      { id: 'usr_6', pseudo: 'anouk_dl', displayName: 'Anouk', role: 'membre', contributions: { '2026-07': 15 } },
    ],
  },
]

/** Données de l'écran d'administration (Phase 1 : entièrement fictives). */
export const MOCK_ADMIN_USERS = [
  { id: 'usr_demo', name: 'Camille', email: 'camille@budgette.app', role: 'admin' as const, level: 12, joined: '2026-01-05', lastSeen: '2026-08-21', status: 'actif' as const, months: 7 },
  { id: 'usr_2', name: 'Jonas', email: 'jonas@example.org', role: 'user' as const, level: 19, joined: '2026-01-19', lastSeen: '2026-08-21', status: 'actif' as const, months: 7 },
  { id: 'usr_3', name: 'Farida', email: 'farida@example.org', role: 'user' as const, level: 7, joined: '2026-03-08', lastSeen: '2026-08-20', status: 'actif' as const, months: 5 },
  { id: 'usr_4', name: 'Elio', email: 'elio@example.org', role: 'user' as const, level: 24, joined: '2026-01-11', lastSeen: '2026-08-18', status: 'actif' as const, months: 7 },
  { id: 'usr_5', name: 'Wassim', email: 'wassim@example.org', role: 'user' as const, level: 2, joined: '2026-07-24', lastSeen: '2026-08-02', status: 'inactif' as const, months: 1 },
  { id: 'usr_6', name: 'Anouk', email: 'anouk@example.org', role: 'user' as const, level: 5, joined: '2026-05-16', lastSeen: '2026-08-09', status: 'suspendu' as const, months: 3 },
]

export const MOCK_FEATURE_FLAGS = [
  { id: 'seasons', label: 'Saisons trimestrielles', description: 'Cycles de défis thématiques de trois mois.', enabled: true, rollout: 100 },
  { id: 'coop_goals', label: 'Objectifs partagés', description: 'Épargner à plusieurs sur un objectif commun.', enabled: false, rollout: 0 },
  { id: 'statement_import', label: 'Import de relevés', description: 'Analyse de relevés PDF. Reporté : la saisie manuelle reste la règle.', enabled: false, rollout: 0 },
  { id: 'weekly_digest', label: 'Récapitulatif hebdomadaire', description: 'E-mail du dimanche soir, avec consentement explicite.', enabled: true, rollout: 60 },
  { id: 'public_leaderboard', label: 'Classement public', description: 'Désactivé : incompatible avec la minimisation des données.', enabled: false, rollout: 0 },
]

export const MOCK_AUDIT_LOG = [
  { at: '2026-08-21T09:14:00.000Z', actor: 'Camille', action: 'feature_flag.update', target: 'weekly_digest', detail: 'déploiement 40 % → 60 %' },
  { at: '2026-08-20T16:02:00.000Z', actor: 'Camille', action: 'user.suspend', target: 'anouk@example.org', detail: 'signalement automatique' },
  { at: '2026-08-19T11:47:00.000Z', actor: 'système', action: 'data.export', target: 'elio@example.org', detail: 'demande RGPD, livrée en 4 min' },
  { at: '2026-08-18T08:30:00.000Z', actor: 'Camille', action: 'challenge.publish', target: 'm_extra_debt', detail: 'nouveau défi mensuel' },
  { at: '2026-08-14T19:05:00.000Z', actor: 'système', action: 'data.erase', target: 'ancien compte', detail: 'suppression définitive après 30 j' },
]
