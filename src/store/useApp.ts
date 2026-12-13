import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  ChallengeCadence,
  Setup,
  ChallengeProgress,
  Friend,
  Goal,
  Group,
  MonthBudget,
  MonthKey,
  PlannedItem,
  Profile,
  SavingsPocket,
  Tag,
  UnlockedBadge,
} from '../domain/types'
import { lineKey } from '../domain/types'
import {
  MOCK_BUDGETS,
  MOCK_CHALLENGE_PROGRESS,
  MOCK_FRIENDS,
  MOCK_GOALS,
  MOCK_GROUPS,
  MOCK_POCKETS,
  MOCK_PLANNED,
  MOCK_PROFILE,
  MOCK_TAGS,
  MOCK_UNLOCKED,
} from '../data/mock'
import { BADGE_BY_ID, CHALLENGES, badgesAcquis, estReussie, mesurer } from '../domain/challenges'
import { pocketCategoryId } from '../domain/budget'
import { CATEGORY_BY_ID } from '../domain/categories'
import { addMonths, monthKey } from '../lib/format'
import { levelFromXp } from '../domain/gamification'
import { VERSION as VERSION_CONDITIONS } from '../domain/legal'
import { newId } from '../lib/id'

/** Ce qu'une clôture a produit, le temps d'une cérémonie. */
export interface Bilan {
  month: MonthKey
  xpGagne: number
  badges: string[]
  niveauAvant: number
  niveauApres: number
}

export type ThemeChoice = 'system' | 'light' | 'dark'

/** Période courante d'un défi, selon sa cadence. */
/** Période à laquelle une quête est rattachée, pour le mois affiché. */
export function periodFor(cadence: ChallengeCadence, month: MonthKey): string {
  switch (cadence) {
    case 'unique':
      return 'once'
    case 'monthly':
      return month
    default:
      return month.slice(0, 4)
  }
}

interface Toast {
  id: number
  title: string
  detail?: string
  tone: 'mint' | 'amber' | 'berry' | 'indigo' | 'orchid'
  icon?: string
}

interface AppState {
  /** Phase 1 : session simulée. Elle sera remplacée par Supabase Auth. */
  authenticated: boolean
  onboarded: boolean
  profile: Profile
  budgets: MonthBudget[]
  pockets: SavingsPocket[]
  goals: Goal[]
  unlocked: UnlockedBadge[]
  challengeProgress: ChallengeProgress[]
  theme: ThemeChoice
  toasts: Toast[]
  /** Mois affiché dans les écrans de saisie et de synthèse. */
  activeMonth: MonthKey
  /** Étiquettes libres, collées sur des lignes de saisie. */
  tags: Tag[]
  /**
   * Mois de comparaison de la saisie : ce qui y figure est « attendu » le mois
   * suivant, sauf lignes ponctuelles et catégories retirées depuis.
   */
  referenceMonth: MonthKey | null
  /** Catégories déclarées « plus d'actualité », et depuis quel mois. */
  retired: Record<string, MonthKey>
  friends: Friend[]
  groups: Group[]
  /** Charges, dettes et versements définis à l'avance au calendrier. */
  planned: PlannedItem[]
  /**
   * Préférence « Afficher de petits défis », posée à la sixième étape du
   * questionnaire d'arrivée. Quand elle est éteinte, les quêtes et le jardin
   * disparaissent de la navigation : le cahier des charges ne les prévoit
   * pas, ils restent une option pour qui les veut.
   */
  petitsDefis: boolean
  /** Identifiants des leçons du tutoriel déjà vues. */
  leconsVues: string[]
  /** Leçon affichée en ce moment, ou `null`. */
  leconEnCours: string | null
  /** Demande l'affichage d'une leçon ; sans effet si elle a déjà été vue. */
  ouvrirLecon: (id: string) => void
  /** Referme la leçon courante et la marque comme vue. */
  fermerLecon: () => void
  /** Remet le tutoriel à zéro : toutes les leçons se rejoueront. */
  rejouerTutoriel: () => void
  /**
   * Instantané de la dernière clôture, consommé par la cérémonie de bilan.
   * `null` le reste du temps : l'écran ne s'ouvre que juste après le geste.
   */
  bilan: Bilan | null

  signIn: () => void
  /** Compte neuf et vide, qui passe par le questionnaire d'arrivée. */
  signUp: () => void
  /**
   * Abandonne une création de compte en cours et revient à la connexion.
   *
   * Sans elle, toucher « Créer un compte » enfermait dans le questionnaire :
   * aucun chemin de retour, pas même le bouton du téléphone, l'écran
   * d'arrivée n'étant pas une route de l'historique.
   */
  cancelSignUp: () => void
  signOut: () => void
  completeOnboarding: (input: { strategyId: string; goal: Goal | null; displayName?: string }) => void
  setDisplayName: (displayName: string) => void
  /** Emblème du profil. `undefined` revient à l'initiale du prénom. */
  setAvatar: (avatar: string | undefined) => void
  /** Photo de profil encodée, ou `undefined` pour la retirer. */
  setPhoto: (photo: string | undefined) => void
  /** Situation de foyer : couple, nombre d'enfants, âges. */
  setFoyer: (foyer: {
    couple?: boolean
    declarationCommune?: boolean
    parentIsole?: boolean
    childrenCount?: number
    childrenAges?: number[]
  }) => void
  /** Enregistre les réponses du questionnaire d'arrivée en six étapes. */
  completeSetup: (input: { displayName: string; setup: Setup }) => void
  /**
   * Enregistre la première saisie : les lignes du mois en cours, leur
   * prévisionnel, et les échéances récurrentes qui prérempliront la suite.
   */
  terminerPremiereSaisie: (lignes: { categoryId: string; label?: string; amount: number }[]) => void
  setTheme: (theme: ThemeChoice) => void
  setActiveMonth: (month: MonthKey) => void
  setLine: (month: MonthKey, categoryId: string, amount: number, key?: string) => void
  /** Montant prévu d'une ligne, saisi dans la vue « Budget prévu ». */
  setPlanned: (month: MonthKey, categoryId: string, planned: number, key?: string) => void
  /**
   * Enregistre une opération et augmente d'autant la ligne visée. Le montant
   * de la ligne reste la seule source des totaux ; l'opération en est le
   * détail daté.
   */
  addOperation: (
    month: MonthKey,
    operation: { categoryId: string; amount: number; label?: string; key?: string },
  ) => void
  addExtraLine: (month: MonthKey, categoryId: string, label?: string, amount?: number) => void
  removeLine: (month: MonthKey, key: string) => void
  ensureMonth: (month: MonthKey) => void
  closeMonth: (month: MonthKey, mood: 1 | 2 | 3 | 4 | 5, note?: string) => void
  reopenMonth: (month: MonthKey) => void
  /** Referme la cérémonie de bilan. */
  clearBilan: () => void
  setPetitsDefis: (actif: boolean) => void
  /**
   * Recalcule les quêtes depuis les données et crédite celles qui viennent
   * d'être réussies. Rejouable sans effet de bord : le registre des quêtes
   * déjà créditées empêche de payer deux fois.
   */
  syncQuetes: () => void
  setStrategy: (strategyId: string) => void
  addGoal: (goal: Goal) => void
  removeGoal: (goalId: string) => void
  contributeToPocket: (pocketId: string, month: MonthKey, amount: number) => void
  addPocket: (pocket: SavingsPocket) => void
  /** Ajoute une somme à un projet, ou en retire une. */
  moveOnProject: (
    pocketId: string,
    movement: { amount: number; kind: 'ajout' | 'utilisation'; note?: string },
  ) => void
  /** Retire un projet. La réserve de sécurité ne se supprime pas. */
  removeProject: (pocketId: string) => void
  /** Renomme un projet, change sa cible ou son échéance. */
  updateProject: (
    pocketId: string,
    patch: Partial<Pick<SavingsPocket, 'label' | 'target' | 'deadline' | 'icon' | 'tone' | 'archived'>>,
  ) => void
  addTag: (tag: Tag) => void
  setLineDetails: (
    month: MonthKey,
    key: string,
    details: { tagIds?: string[]; oneOff?: boolean; label?: string; paid?: boolean },
  ) => void
  setReferenceMonth: (month: MonthKey | null) => void
  retireCategory: (categoryId: string, month: MonthKey) => void
  restoreCategory: (categoryId: string) => void
  requestFriend: (friend: Friend) => void
  acceptFriend: (friendId: string) => void
  createGroup: (group: Group) => void
  updateGroupGoal: (
    groupId: string,
    patch: Partial<Pick<Group, 'name' | 'goalKind' | 'goalLabel' | 'targetAmount' | 'deadline' | 'icon' | 'tone'>>,
  ) => void
  removeGroupMember: (groupId: string, memberId: string) => void
  leaveGroup: (groupId: string) => void
  contributeToGroup: (groupId: string, month: MonthKey, amount: number) => void
  addPlanned: (item: PlannedItem) => void
  removePlanned: (id: string) => void
  grantXp: (amount: number, reason: string) => void
  pushToast: (toast: Omit<Toast, 'id'>) => void
  dismissToast: (id: number) => void
  resetDemo: () => void
  /** Enregistre l'acceptation des conditions et de la politique de confidentialité. */
  accepterConditions: (choix: { statistiques: boolean }) => void
  /** Efface tout, définitivement, et renvoie à l'écran de connexion. */
  supprimerCompte: () => void
}

const initial = () => ({
  authenticated: false,
  onboarded: true,
  profile: MOCK_PROFILE,
  budgets: MOCK_BUDGETS,
  pockets: MOCK_POCKETS,
  goals: MOCK_GOALS,
  unlocked: MOCK_UNLOCKED,
  challengeProgress: MOCK_CHALLENGE_PROGRESS as ChallengeProgress[],
  theme: 'system' as ThemeChoice,
  toasts: [] as Toast[],
  activeMonth: latestMonth(MOCK_BUDGETS),
  tags: MOCK_TAGS,
  // Le dernier mois clôturé du jeu de démonstration sert de référence.
  referenceMonth: '2026-07' as MonthKey | null,
  retired: {} as Record<string, MonthKey>,
  friends: MOCK_FRIENDS,
  groups: MOCK_GROUPS,
  planned: MOCK_PLANNED,
  // Éteint par défaut : le cahier des charges décrit cinq destinations, et
  // les petits défis sont une option à activer, pas le réglage d'usine.
  petitsDefis: false,
  leconsVues: [] as string[],
  leconEnCours: null as string | null,
  bilan: null as Bilan | null,
})

/**
 * Compte neuf.
 *
 * `initial()` porte le jeu de démonstration : douze mois saisis, des badges
 * déjà décrochés, un objectif en cours. Utile pour montrer l'application
 * remplie, inutilisable pour juger l'arrivée d'une personne qui n'a rien.
 * Cette fonction produit l'autre extrémité : un compte vide, sur le mois
 * courant, sans nom ni objectif.
 */
function vierge() {
  const mois = monthKey(new Date())
  return {
    ...initial(),
    onboarded: false,
    profile: {
      ...MOCK_PROFILE,
      id: 'usr_nouveau',
      pseudo: '',
      displayName: '',
      email: '',
      role: 'user' as const,
      createdAt: new Date().toISOString(),
      photo: undefined,
      setup: undefined,
      /*
       * Un compte neuf n'a consenti à rien. C'est ce qui déclenche l'écran
       * des conditions, avant la moindre question personnelle.
       */
      consents: { analyticsOptIn: false },
      xp: 0,
      streak: { current: 0, best: 0 },
    },
    budgets: [{ month: mois, lines: [], closed: false }] as MonthBudget[],
    goals: [] as Goal[],
    unlocked: [] as UnlockedBadge[],
    challengeProgress: [] as ChallengeProgress[],
    pockets: [] as SavingsPocket[],
    planned: [] as PlannedItem[],
    friends: [] as Friend[],
    groups: [] as Group[],
    activeMonth: mois,
    referenceMonth: null as MonthKey | null,
  }
}

function latestMonth(budgets: MonthBudget[]): MonthKey {
  const live = monthKey(new Date())
  return budgets.some((b) => b.month === live)
    ? live
    : (budgets[budgets.length - 1]?.month ?? live)
}

let toastId = 0

/**
 * Stockage tolérant aux pannes : en navigation privée ou en aperçu, l'accès à
 * `localStorage` peut lever une exception. L'app doit alors fonctionner
 * normalement, simplement sans persistance.
 */
const safeStorage = createJSONStorage(() => {
  try {
    const probe = '__budgette__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return window.localStorage
  } catch {
    const memory = new Map<string, string>()
    return {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => void memory.set(key, value),
      removeItem: (key: string) => void memory.delete(key),
    }
  }
})

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      ...initial(),

      signIn: () => set({ authenticated: true }),
      signUp: () => set({ ...vierge(), authenticated: true }),
      cancelSignUp: () => set({ authenticated: false, onboarded: true }),
      signOut: () => set({ authenticated: false }),

      completeOnboarding: ({ strategyId, goal, displayName }) =>
        set((state) => ({
          onboarded: true,
          authenticated: true,
          // Sans objectif, la liste reste vide : la section Objectifs porte
          // alors une pastille, plutôt que de bloquer l'entrée dans l'app.
          goals: goal ? [goal, ...state.goals.filter((g) => g.id !== goal.id)] : state.goals,
          profile: {
            ...state.profile,
            strategyId,
            displayName: displayName?.trim() || state.profile.displayName,
          },
        })),

      completeSetup: ({ displayName, setup }) =>
        set((state) => ({
          onboarded: true,
          authenticated: true,
          profile: {
            ...state.profile,
            displayName: displayName.trim() || state.profile.displayName,
            setup,
          },
        })),

      /*
       * Une seule saisie, trois effets. Le montant devient la ligne du mois
       * en cours et son prévisionnel — ce qui est déclaré comme récurrent
       * est, par définition, ce qu'on prévoyait. Et chaque ligne devient une
       * échéance mensuelle au calendrier, pour que les mois suivants
       * s'ouvrent déjà remplis au lieu d'être à ressaisir.
       */
      terminerPremiereSaisie: (lignes) => {
        const mois = get().activeMonth
        for (const ligne of lignes) {
          if (ligne.amount <= 0) continue
          get().setLine(mois, ligne.categoryId, ligne.amount)
          get().setPlanned(mois, ligne.categoryId, ligne.amount)
          get().addPlanned({
            id: newId('pln'),
            label: ligne.label ?? CATEGORY_BY_ID[ligne.categoryId]?.label ?? 'Ligne',
            categoryId: ligne.categoryId,
            amount: ligne.amount,
            day: 1,
            recurrence: 'monthly',
          })
        }
        set((state) => ({
          profile: state.profile.setup
            ? { ...state.profile, setup: { ...state.profile.setup, premiereSaisie: new Date().toISOString() } }
            : state.profile,
        }))
      },

      setAvatar: (avatar) => set((state) => ({ profile: { ...state.profile, avatar } })),

      setPhoto: (photo) => set((state) => ({ profile: { ...state.profile, photo } })),

      /*
       * Le foyer ne se modifie que si le questionnaire a été rempli : sans
       * lui, il n'y a pas de `setup` à compléter, et inventer des réponses
       * par défaut ferait passer le questionnaire pour fait.
       */
      setFoyer: (foyer) =>
        set((state) => {
          const setup = state.profile.setup
          if (!setup) return {}
          return { profile: { ...state.profile, setup: { ...setup, ...foyer } } }
        }),

      setDisplayName: (displayName) =>
        set((state) => ({ profile: { ...state.profile, displayName: displayName.trim() } })),

      setTheme: (theme) => set({ theme }),
      setActiveMonth: (activeMonth) => set({ activeMonth }),

      /**
       * Ouvre un mois, et le prépare.
       *
       * Un mois neuf n'arrive pas vide : le cahier des charges veut que
       * l'utilisateur « vérifie les montants et puisse ajuster leur
       * répartition » — il faut donc qu'il y ait quelque chose à vérifier.
       * Le prévisionnel est repris du mois précédent, prévision d'abord, à
       * défaut montant réel, et les montants réels partent à zéro : c'est le
       * mois à venir, rien n'a encore eu lieu.
       *
       * Ce qui n'est pas reconduit : le report de fin de mois, écrit par la
       * clôture ; les dépenses ponctuelles, qui ne se répètent pas par
       * définition ; les postes retirés depuis.
       */
      ensureMonth: (month) =>
        set((state) => {
          if (state.budgets.some((b) => b.month === month)) return state

          const precedent = state.budgets.find((b) => b.month === addMonths(month, -1))
          const lines = (precedent?.lines ?? [])
            .filter(
              (line) =>
                !line.oneOff &&
                !state.retired[line.categoryId] &&
                line.categoryId !== 'inc_carryover' &&
                (line.planned ?? line.amount) > 0,
            )
            .map((line) => ({
              categoryId: line.categoryId,
              key: line.key,
              label: line.label,
              tagIds: line.tagIds,
              amount: 0,
              planned: line.planned ?? line.amount,
            }))

          return {
            budgets: [...state.budgets, { month, lines, closed: false }].sort((a, b) =>
              a.month.localeCompare(b.month),
            ),
          }
        }),

      setLine: (month, categoryId, amount, key) =>
        set((state) => {
          const budgets = state.budgets.some((b) => b.month === month)
            ? state.budgets
            : [...state.budgets, { month, lines: [], closed: false }].sort((a, b) =>
                a.month.localeCompare(b.month),
              )

          const cible = key ?? categoryId
          return {
            budgets: budgets.map((budget) => {
              if (budget.month !== month || budget.closed) return budget
              // Le montant change, mais les étiquettes, l'intitulé et le
              // caractère ponctuel de la ligne survivent à la modification.
              const existing = budget.lines.find((l) => lineKey(l) === cible)
              const lines = budget.lines.filter((l) => lineKey(l) !== cible)
              /*
               * Une ligne à zéro disparaît — sauf si elle porte une prévision.
               * Prévoir 400 € et n'avoir encore rien payé est l'état normal
               * d'un début de mois : effacer la ligne effacerait la prévision.
               */
              if (amount > 0 || existing?.planned !== undefined) {
                lines.push({ ...existing, categoryId, key, amount })
              }
              return { ...budget, lines }
            }),
          }
        }),

      addOperation: (month, operation) => {
        if (operation.amount <= 0) return
        get().ensureMonth(month)

        const budget = get().budgets.find((b) => b.month === month)
        if (!budget || budget.closed) return

        const cible = operation.key ?? operation.categoryId
        const ligne = budget.lines.find((l) => lineKey(l) === cible)
        const actuel = ligne?.amount ?? 0
        const cumul = actuel + operation.amount
        get().setLine(month, operation.categoryId, cumul, operation.key)

        /*
         * Une opération, c'est de l'argent qui a bougé : la ligne doit donc
         * se pointer toute seule. Sans cela, « charges payées » restait à
         * zéro alors qu'on venait de payer, et il fallait deviner qu'un
         * second geste attendait ailleurs.
         *
         * Le pointage n'est posé qu'une fois le montant prévu atteint : un
         * acompte de 300 € sur un loyer de 745 € n'a pas soldé le loyer, et
         * l'annoncer payé serait un mensonge plus coûteux que l'oubli.
         */
        const flow = CATEGORY_BY_ID[operation.categoryId]?.flow
        const sePointe = flow === 'charge' || flow === 'debt' || flow === 'saving' || flow === 'provision'
        if (sePointe && cumul >= (ligne?.planned ?? 0)) {
          get().setLineDetails(month, cible, { paid: true })
        }

        set((state) => ({
          budgets: state.budgets.map((b) =>
            b.month === month
              ? {
                  ...b,
                  operations: [
                    ...(b.operations ?? []),
                    { id: newId('op'), date: new Date().toISOString(), ...operation },
                  ],
                }
              : b,
          ),
        }))

        get().pushToast({
          title: 'Opération enregistrée',
          detail: `${operation.label ?? CATEGORY_BY_ID[operation.categoryId]?.label ?? 'Dépense'} · ${operation.amount} €`,
          tone: 'mint',
          icon: 'Check',
        })
      },

      setPlanned: (month, categoryId, planned, key) =>
        set((state) => {
          const budgets = state.budgets.some((b) => b.month === month)
            ? state.budgets
            : [...state.budgets, { month, lines: [], closed: false }].sort((a, b) =>
                a.month.localeCompare(b.month),
              )

          const cible = key ?? categoryId
          return {
            budgets: budgets.map((budget) => {
              if (budget.month !== month || budget.closed) return budget
              const existing = budget.lines.find((l) => lineKey(l) === cible)
              const lines = budget.lines.filter((l) => lineKey(l) !== cible)

              // Remettre la prévision à zéro, c'est la retirer : la ligne ne
              // survit alors que si un montant réel y figure déjà.
              if (planned > 0) {
                lines.push({ ...existing, categoryId, key, amount: existing?.amount ?? 0, planned })
              } else if ((existing?.amount ?? 0) > 0) {
                lines.push({ ...existing, categoryId, key, amount: existing!.amount, planned: undefined })
              }
              return { ...budget, lines }
            }),
          }
        }),

      // Une ligne supplémentaire sous une catégorie déjà servie : elle reçoit
      // sa propre clé et, souvent, son propre intitulé.
      addExtraLine: (month, categoryId, label, amount = 0) => {
        get().ensureMonth(month)
        set((state) => ({
          budgets: state.budgets.map((budget) => {
            if (budget.month !== month || budget.closed) return budget
            const existants = budget.lines.filter((l) => l.categoryId === categoryId)
            const key = `${categoryId}~${Date.now().toString(36)}${existants.length}`

            /*
             * Deux lignes d'une même catégorie sans intitulé afficheraient
             * « Loyer » deux fois, sans rien pour les distinguer — c'est
             * exactement ce qu'on veut éviter. À partir de la deuxième, un
             * intitulé numéroté est posé d'office, et reste modifiable.
             * La première ligne, elle, garde le nom de sa catégorie.
             */
            const nomCategorie = CATEGORY_BY_ID[categoryId]?.label ?? 'Ligne'
            const intitule = label ?? (existants.length > 0 ? `${nomCategorie} ${existants.length + 1}` : undefined)

            // La ligne d'origine était anonyme : elle devient explicitement la
            // première, pour que la paire se lise « Loyer 1 » et « Loyer 2 ».
            const lignes = budget.lines.map((l) =>
              l.categoryId === categoryId && existants.length === 1 && !l.label
                ? { ...l, label: `${nomCategorie} 1` }
                : l,
            )

            return { ...budget, lines: [...lignes, { categoryId, key, label: intitule, amount }] }
          }),
        }))
      },

      removeLine: (month, key) =>
        set((state) => ({
          budgets: state.budgets.map((budget) =>
            budget.month !== month || budget.closed
              ? budget
              : { ...budget, lines: budget.lines.filter((l) => lineKey(l) !== key) },
          ),
        })),

      closeMonth: (month, mood, note) => {
        const budget = get().budgets.find((b) => b.month === month)
        if (!budget || budget.closed) return

        // Instantané d'avant : la cérémonie compare, elle ne recalcule pas.
        const avant = {
          xp: get().profile.xp,
          badges: new Set(get().unlocked.map((u) => u.badgeId)),
        }
        set((state) => ({
          budgets: state.budgets.map((b) =>
            b.month === month ? { ...b, closed: true, closedAt: new Date().toISOString(), mood, note } : b,
          ),
          // Le mois qu'on vient de clôturer devient la nouvelle référence :
          // c'est lui qui dira ce qui est attendu le mois prochain.
          referenceMonth: month,
        }))
        // Le reste de fin de mois se reporte en tête des revenus du mois
        // suivant : l'argent qui n'a pas été dépensé n'a pas disparu.
        const totals = budget.lines.reduce(
          (acc, line) => {
            const category = CATEGORY_BY_ID[line.categoryId]
            if (category) acc[category.flow] = (acc[category.flow] ?? 0) + line.amount
            return acc
          },
          {} as Record<string, number>,
        )
        const reste =
          (totals.income ?? 0) - (totals.charge ?? 0) - (totals.debt ?? 0) - (totals.saving ?? 0) - (totals.envelope ?? 0)
        if (reste > 0) {
          const suivant = addMonths(month, 1)
          get().ensureMonth(suivant)
          get().setLine(suivant, 'inc_carryover', Math.round(reste))
        }
        get().syncQuetes()

        const apres = get()
        set({
          bilan: {
            month,
            xpGagne: apres.profile.xp - avant.xp,
            badges: apres.unlocked.filter((u) => !avant.badges.has(u.badgeId)).map((u) => u.badgeId),
            niveauAvant: levelFromXp(avant.xp).level,
            niveauApres: levelFromXp(apres.profile.xp).level,
          },
        })
      },

      clearBilan: () => set({ bilan: null }),

      setPetitsDefis: (petitsDefis) => set({ petitsDefis }),

      /*
       * Une leçon ne s'ouvre qu'une fois, et jamais par-dessus une autre :
       * deux explications empilées, c'est une explication de trop.
       */
      ouvrirLecon: (id) =>
        set((state) =>
          state.leconsVues.includes(id) || state.leconEnCours ? {} : { leconEnCours: id },
        ),

      fermerLecon: () =>
        set((state) => ({
          leconEnCours: null,
          leconsVues: state.leconEnCours && !state.leconsVues.includes(state.leconEnCours)
            ? [...state.leconsVues, state.leconEnCours]
            : state.leconsVues,
        })),

      rejouerTutoriel: () => set({ leconsVues: [], leconEnCours: null }),

      reopenMonth: (month) =>
        set((state) => ({
          budgets: state.budgets.map((b) =>
            b.month === month ? { ...b, closed: false, closedAt: undefined } : b,
          ),
        })),

      syncQuetes: () => {
        const state = get()
        const { budgets, pockets, goals } = state

        /*
         * Périodes à examiner. Une quête ponctuelle ne se joue qu'une fois ;
         * une quête mensuelle se rejoue à chaque mois saisi ; une quête
         * annuelle, à chaque année représentée. On ne parcourt que ce qui
         * existe : un compte neuf ne fait donc presque rien ici.
         */
        const mois = budgets.map((b) => b.month).sort()
        const annees = [...new Set(mois.map((m) => m.slice(0, 4)))]

        const nouvelles: { challengeId: string; period: string; xp: number; titre: string }[] = []

        for (const challenge of CHALLENGES) {
          const periodes =
            challenge.cadence === 'unique'
              ? ['once']
              : challenge.cadence === 'monthly'
                ? mois
                : annees

          for (const period of periodes) {
            const dejaCredite = state.challengeProgress.some(
              (p) => p.challengeId === challenge.id && p.period === period && p.completed,
            )
            if (dejaCredite) continue

            // Le mois de mesure : la période elle-même pour une quête
            // mensuelle, le premier mois de l'année pour une quête annuelle,
            // le mois courant pour une quête ponctuelle.
            const moisMesure =
              challenge.cadence === 'monthly'
                ? period
                : challenge.cadence === 'yearly'
                  ? (mois.find((m) => m.startsWith(period)) ?? state.activeMonth)
                  : state.activeMonth

            const ctx = { budgets, month: moisMesure, pockets, goals }
            if (estReussie(challenge, mesurer(challenge, ctx), ctx)) {
              nouvelles.push({
                challengeId: challenge.id,
                period,
                xp: challenge.xp,
                titre: challenge.title,
              })
            }
          }
        }

        /*
         * Badges. Ils étaient posés à la main dans le jeu de démonstration et
         * ne se débloquaient jamais autrement. Ils suivent désormais le même
         * chemin que les quêtes : mesurés, puis crédités une fois.
         */
        const dejaObtenus = new Set(state.unlocked.map((u) => u.badgeId))
        const ctxBadges = {
          budgets,
          month: state.activeMonth,
          pockets,
          goals,
          retired: state.retired,
        }
        const nouveauxBadges = badgesAcquis(ctxBadges, state.profile.streak.best).filter(
          (id) => !dejaObtenus.has(id),
        )

        if (nouvelles.length === 0 && nouveauxBadges.length === 0) return

        const gain =
          nouvelles.reduce((total, n) => total + n.xp, 0) +
          nouveauxBadges.reduce((total, id) => total + (BADGE_BY_ID[id]?.xp ?? 0), 0)
        set((current) => ({
          challengeProgress: [
            ...current.challengeProgress,
            ...nouvelles.map((n) => ({
              challengeId: n.challengeId,
              period: n.period,
              value: 1,
              completed: true,
              completedAt: new Date().toISOString(),
            })),
          ],
          unlocked: [
            ...current.unlocked,
            ...nouveauxBadges.map((badgeId) => ({ badgeId, unlockedAt: new Date().toISOString() })),
          ],
          profile: { ...current.profile, xp: current.profile.xp + gain },
        }))

        /*
         * Une seule notification, même quand plusieurs quêtes tombent
         * ensemble : la première saisie en valide quatre d'un coup, et
         * quatre bulles empilées noieraient le message.
         *
         * Elle passe par `pushToast` et non par la liste directement : c'est
         * `pushToast` qui arme le minuteur de disparition. Écrite à la main,
         * la bulle restait à l'écran jusqu'à ce qu'on la touche.
         */
        get().pushToast({
          title:
            nouvelles.length === 0
              ? `${nouveauxBadges.length} badge${nouveauxBadges.length > 1 ? 's' : ''} débloqué${nouveauxBadges.length > 1 ? 's' : ''}`
              : nouvelles.length === 1
                ? nouvelles[0].titre
                : `${nouvelles.length} quêtes validées`,
          detail: `+${gain} XP`,
          tone: 'amber',
          icon: 'Trophy',
        })
      },

      setStrategy: (strategyId) =>
        set((state) => ({ profile: { ...state.profile, strategyId } })),

      addGoal: (goal) => set((state) => ({ goals: [...state.goals, goal] })),
      removeGoal: (goalId) => set((state) => ({ goals: state.goals.filter((g) => g.id !== goalId) })),

      addPocket: (pocket) => set((state) => ({ pockets: [...state.pockets, pocket] })),

      moveOnProject: (pocketId, movement) => {
        const projet = get().pockets.find((p) => p.id === pocketId)
        if (!projet || movement.amount <= 0) return
        set((state) => ({
          pockets: state.pockets.map((p) =>
            p.id === pocketId
              ? {
                  ...p,
                  movements: [
                    ...(p.movements ?? []),
                    { id: newId('mv'), date: new Date().toISOString(), ...movement },
                  ],
                }
              : p,
          ),
        }))
        get().pushToast(
          movement.kind === 'ajout'
            ? {
                title: 'Somme ajoutée',
                detail: `${movement.amount} € sur « ${projet.label} »`,
                tone: 'mint',
                icon: 'PiggyBank',
              }
            : {
                title: 'Retrait enregistré',
                detail: `${movement.amount} € repris sur « ${projet.label} »`,
                tone: 'amber',
                icon: 'ArrowDownFromLine',
              },
        )
      },

      updateProject: (pocketId, patch) =>
        set((state) => ({
          pockets: state.pockets.map((p) => (p.id === pocketId ? { ...p, ...patch } : p)),
        })),

      removeProject: (pocketId) =>
        set((state) => ({
          pockets: state.pockets.filter((p) => p.id !== pocketId || Boolean(p.priority)),
        })),

      // Verser dans une poche, c'est écrire la ligne d'épargne du mois :
      // l'écran Objectifs et l'écran de saisie regardent le même chiffre.
      contributeToPocket: (pocketId, month, amount) => {
        const categoryId = pocketCategoryId(pocketId)
        const budget = get().budgets.find((b) => b.month === month)
        const current = budget?.lines.find((l) => l.categoryId === categoryId)?.amount ?? 0
        get().setLine(month, categoryId, current + amount)
      },

      grantXp: (amount, reason) => {
        set((state) => ({ profile: { ...state.profile, xp: state.profile.xp + amount } }))
        get().pushToast({ title: `+${amount} XP`, detail: reason, tone: 'amber', icon: 'Sparkles' })
      },

      pushToast: (toast) => {
        toastId += 1
        const id = toastId
        set((state) => {
          // Une notification identique déjà visible est remplacée plutôt
          // qu'empilée : cliquer cinq fois sur une stratégie ne doit pas
          // produire cinq bandeaux superposés.
          const jumelle = state.toasts.find((t) => t.title === toast.title && t.detail === toast.detail)
          if (jumelle) return state
          return { toasts: [...state.toasts, { ...toast, id }].slice(-3) }
        })
        window.setTimeout(() => get().dismissToast(id), 4600)
      },

      dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

      addTag: (tag) => set((state) => ({ tags: [...state.tags, tag] })),

      setLineDetails: (month, key, details) =>
        set((state) => ({
          budgets: state.budgets.map((budget) => {
            if (budget.month !== month) return budget
            return {
              ...budget,
              lines: budget.lines.map((line) => (lineKey(line) === key ? { ...line, ...details } : line)),
            }
          }),
        })),

      setReferenceMonth: (month) => set({ referenceMonth: month }),

      retireCategory: (categoryId, month) =>
        set((state) => ({ retired: { ...state.retired, [categoryId]: month } })),

      restoreCategory: (categoryId) =>
        set((state) => {
          const { [categoryId]: _removed, ...rest } = state.retired
          return { retired: rest }
        }),

      requestFriend: (friend) =>
        set((state) =>
          state.friends.some((f) => f.id === friend.id)
            ? state
            : { friends: [...state.friends, { ...friend, status: 'demande_envoyee' }] },
        ),

      acceptFriend: (friendId) =>
        set((state) => ({
          friends: state.friends.map((f) => (f.id === friendId ? { ...f, status: 'ami' } : f)),
        })),

      createGroup: (group) => {
        set((state) => ({
          groups: [...state.groups, group],
        }))
        get().pushToast({ title: 'Groupe créé !', detail: group.name, tone: 'indigo', icon: 'Users' })
      },

      updateGroupGoal: (groupId, patch) =>
        set((state) => ({
          groups: state.groups.map((g) => (g.id === groupId ? { ...g, ...patch } : g)),
        })),

      removeGroupMember: (groupId, memberId) =>
        set((state) => ({
          groups: state.groups.map((g) =>
            g.id === groupId ? { ...g, members: g.members.filter((m) => m.id !== memberId) } : g,
          ),
        })),

      leaveGroup: (groupId) =>
        set((state) => ({ groups: state.groups.filter((g) => g.id !== groupId) })),

      contributeToGroup: (groupId, month, amount) =>
        set((state) => ({
          groups: state.groups.map((group) => {
            if (group.id !== groupId) return group
            return {
              ...group,
              members: group.members.map((member) =>
                member.id === state.profile.id
                  ? {
                      ...member,
                      contributions: {
                        ...member.contributions,
                        [month]: (member.contributions[month] ?? 0) + amount,
                      },
                    }
                  : member,
              ),
            }
          }),
        })),

      addPlanned: (item) => set((state) => ({ planned: [...state.planned, item] })),
      removePlanned: (id) => set((state) => ({ planned: state.planned.filter((p) => p.id !== id) })),

      resetDemo: () => set({ ...initial(), authenticated: true }),

      accepterConditions: ({ statistiques }) =>
        set((state) => {
          const maintenant = new Date().toISOString()
          return {
            profile: {
              ...state.profile,
              consents: {
                termsAcceptedAt: maintenant,
                privacyAcceptedAt: maintenant,
                termsVersion: VERSION_CONDITIONS,
                analyticsOptIn: statistiques,
              },
            },
          }
        }),

      /*
       * Suppression du compte. Les boutiques l'exigent, et elle doit être
       * réelle : on vide le stockage avant de remettre l'application à zéro,
       * sinon la persistance réécrirait aussitôt ce qu'on vient d'effacer.
       */
      supprimerCompte: () => {
        try {
          localStorage.removeItem('budgette-demo')
        } catch {
          /* Navigation privée, stockage bloqué : il n'y avait rien à effacer. */
        }
        set({ ...vierge(), authenticated: false, onboarded: false })
      },
    }),
    {
      name: 'budgette-demo',
      storage: safeStorage,
      // La session, les notifications et la cérémonie de clôture ne sont
      // jamais persistées : rouvrir l'application ne doit pas rejouer un
      // bilan déjà vu.
      partialize: ({
        toasts: _toasts,
        authenticated: _auth,
        bilan: _bilan,
        leconEnCours: _lecon,
        ...rest
      }) => rest,
      /*
       * Un état persisté d'une version antérieure est jeté, pas raccommodé :
       * ce sont des données de démonstration, et les garder ferait cohabiter
       * l'ancien profil avec le nouveau jeu. La v3 introduit les étiquettes, les
       * groupes et le mois de référence.
       */
      version: 5,
      migrate: () => ({ ...initial() }),
    },
  ),
)

/* ----------------------------- Sélecteurs ------------------------------ */

export function useBudget(month: MonthKey): MonthBudget | undefined {
  return useApp((s) => s.budgets.find((b) => b.month === month))
}

/**
 * État enregistré d'une quête sur le mois affiché.
 *
 * Il dit seulement si la quête a déjà été créditée en expérience. L'affichage,
 * lui, se fonde sur la mesure en direct : une quête peut redevenir non
 * atteinte si l'utilisateur corrige sa saisie, sans qu'on lui reprenne l'XP.
 */
export function useChallengeState(challengeId: string): ChallengeProgress | undefined {
  const challenge = CHALLENGES.find((c) => c.id === challengeId)
  const month = useApp((s) => s.activeMonth)
  const period = challenge ? periodFor(challenge.cadence, month) : ''
  return useApp((s) => s.challengeProgress.find((p) => p.challengeId === challengeId && p.period === period))
}
