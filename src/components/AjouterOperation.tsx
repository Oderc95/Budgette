import { useCallback, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import clsx from 'clsx'
import { useApp } from '../store/useApp'
import { CATEGORIES, CATEGORY_BY_ID, FAMILY_META, FLOW_META } from '../domain/categories'
import { Button } from './ui/primitives'
import { TONE } from './ui/tone'
import { Icon } from './Icon'
import { euro, monthLabel } from '../lib/format'
import { useBoutonRetour } from '../lib/useBoutonRetour'
import { useLecon } from '../lib/useLecon'

/**
 * Ajouter une opération.
 *
 * Le cahier des charges veut qu'on puisse renseigner un mouvement sans passer
 * par l'écran de saisie complet : c'est le geste du quotidien, celui qu'on
 * fait en sortant du magasin ou le jour de la paie. Le panneau s'ouvre donc
 * de partout, tient en quatre gestes — le sens, chercher, choisir, chiffrer —
 * et se referme.
 *
 * **Le sens se choisit en premier, et se voit sans chercher.** Une opération
 * n'est pas forcément une dépense : un salaire, un remboursement, une prime
 * en sont aussi. Un panneau qui n'offrirait que des dépenses laisserait
 * croire que les rentrées se saisissent ailleurs — elles se saisissent ici.
 *
 * La recherche porte sur le nom du poste, sur celui de sa famille et sur des
 * synonymes : on tape « courses » et on trouve « Épicerie », parce qu'on ne
 * connaît pas par cœur le nom que l'application a choisi.
 */

/**
 * Les deux sens d'une opération.
 *
 * Les rentrées viennent en premier, comme partout ailleurs : les revenus sont
 * le premier des six postes du mois, la première carte de l'accueil, la
 * première question du prévisionnel. Un budget commence par ce qui entre.
 */
const SENS = [
  {
    id: 'rentree' as const,
    label: 'Rentrée d’argent',
    icon: 'TrendingUp',
    verbe: 'Reçu',
    tone: 'mint' as const,
  },
  {
    id: 'depense' as const,
    label: 'Dépense',
    icon: 'ArrowDownFromLine',
    verbe: 'Dépensé',
    tone: 'berry' as const,
  },
]
export function AjouterOperation({
  month,
  onClose,
}: {
  month: string
  onClose: () => void
}) {
  const addOperation = useApp((s) => s.addOperation)
  const budgets = useApp((s) => s.budgets)

  /*
   * Sens proposé d'emblée. Tant qu'aucun revenu n'est saisi pour le mois,
   * c'est la rentrée : un mois sans revenu n'a pas de quoi financer une
   * dépense, et c'est le premier geste à faire. Une fois le revenu posé, la
   * dépense redevient le geste courant.
   */
  const aDesRevenus = (budgets.find((b) => b.month === month)?.lines ?? []).some(
    (l) => CATEGORY_BY_ID[l.categoryId]?.flow === 'income' && l.amount > 0,
  )
  const [sens, setSens] = useState<'depense' | 'rentree'>(aDesRevenus ? 'depense' : 'rentree')

  // Le sens décide de tout le reste : c'est ce qu'il faut expliquer d'abord.
  useLecon('operation', true)
  const [recherche, setRecherche] = useState('')
  const [choisie, setChoisie] = useState<string | null>(null)
  const [montant, setMontant] = useState('')
  const [libelle, setLibelle] = useState('')

  const resultats = useMemo(() => {
    const terme = recherche
      .trim()
      .toLowerCase()
      .normalize('NFD')
      // Les accents ne doivent pas faire échouer la recherche : « epicerie »
      // trouve « Épicerie ».
      .replace(/\p{Diacritic}/gu, '')
    const correspond = (texte: string) =>
      texte.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').includes(terme)

    return CATEGORIES.filter(
      (c) =>
        (sens === 'rentree' ? c.flow === 'income' : c.flow !== 'income') &&
        // Le report de fin de mois est écrit par la clôture : il se lit, il
        // ne se saisit pas.
        c.id !== 'inc_carryover' &&
        (terme.length === 0 ||
          correspond(c.label) ||
          correspond(FAMILY_META[c.family].label) ||
          (c.aliases ?? []).some(correspond)),
    ).slice(0, terme.length === 0 ? 8 : 20)
  }, [recherche, sens])

  /*
   * Le bouton retour défait le dernier geste plutôt que de tout fermer :
   * revenir au choix du poste si l'on est sur le montant, fermer sinon.
   */
  const reculer = useCallback(() => {
    if (choisie) setChoisie(null)
    else onClose()
  }, [choisie, onClose])
  useBoutonRetour(true, reculer)

  const categorie = choisie ? CATEGORY_BY_ID[choisie] : null
  const valeur = Math.max(0, Number(montant))

  function enregistrer() {
    if (!categorie || valeur <= 0) return
    addOperation(month, {
      categoryId: categorie.id,
      amount: valeur,
      label: libelle.trim() || undefined,
    })
    onClose()
  }

  return (
    <motion.div
      className="pad-safe-top pad-safe-x pad-safe-bottom [--pad-x:1.25rem] [--pad-bottom:1.25rem] fixed inset-0 z-[65] flex flex-col overflow-y-auto bg-bg/95 backdrop-blur-xl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Ajouter une opération"
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 py-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow">{monthLabel(month)}</p>
            <h2 className="mt-0.5 font-display text-[1.5rem] leading-tight text-ink">Ajouter une opération</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-ink-soft transition hover:bg-surface-2"
          >
            <Icon name="X" size={17} />
          </button>
        </div>

        {/*
          Le sens, avant tout le reste. Changer de sens remet le choix du
          poste à zéro : un salaire n'est pas une catégorie de dépense, garder
          la sélection n'aurait pas de sens.
        */}
        <div className="flex gap-1.5 rounded-full border border-line bg-surface-2 p-1" data-lecon="sens">
          {SENS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                setSens(option.id)
                setChoisie(null)
                setRecherche('')
              }}
              aria-pressed={sens === option.id}
              className={clsx(
                'flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 text-[0.86rem] font-semibold transition',
                sens === option.id
                  ? clsx(TONE[option.tone].solid, 'text-on-accent shadow-soft')
                  : 'text-ink-soft hover:text-ink',
              )}
            >
              <Icon name={option.icon} size={15} />
              {option.label}
            </button>
          ))}
        </div>

        {categorie ? (
          /* Poste choisi : on ne demande plus que le montant. */
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setChoisie(null)}
              className={clsx(
                'flex items-center gap-3 rounded-2xl border p-3 text-left',
                TONE[FLOW_META[categorie.flow].tone].bg,
                TONE[FLOW_META[categorie.flow].tone].border,
              )}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface text-ink-soft">
                <Icon name={categorie.icon} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.92rem] font-semibold text-ink">{categorie.label}</span>
                <span className="block text-[0.74rem] text-ink-muted">
                  {/* Famille et poste portent parfois le même nom — « Revenus ·
                      Revenus » ne dit rien deux fois utilement. */}
                  {FAMILY_META[categorie.family].label === FLOW_META[categorie.flow].label
                    ? FLOW_META[categorie.flow].label
                    : `${FAMILY_META[categorie.family].label} · ${FLOW_META[categorie.flow].label}`}
                </span>
              </span>
              <span className="shrink-0 text-[0.76rem] font-semibold text-brand-deep">Changer</span>
            </button>

            <label className="relative">
              <span className="sr-only">Montant</span>
              <input
                autoFocus
                type="number"
                inputMode="decimal"
                min={0}
                value={montant}
                onChange={(event) => setMontant(event.target.value)}
                placeholder="0"
                aria-label="Montant de l’opération"
                className="tabular w-full rounded-2xl border border-line bg-surface px-4 py-4 pr-10 text-right font-display text-3xl text-ink outline-none focus:border-brand"
              />
              <span className="pointer-events-none absolute inset-y-0 right-4 grid place-items-center font-display text-2xl text-ink-muted">
                €
              </span>
            </label>

            <input
              value={libelle}
              onChange={(event) => setLibelle(event.target.value)}
              placeholder="Libellé (facultatif)"
              aria-label="Libellé"
              className="rounded-xl border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-brand"
            />

            {/* Le bouton porte la couleur du sens : vert pour ce qui entre,
                framboise pour ce qui sort. Le geste se confirme de l'œil
                avant de se lire. */}
            <Button
              size="lg"
              full
              icon="Check"
              disabled={valeur <= 0}
              onClick={enregistrer}
              className={clsx(
                sens === 'rentree' && 'bg-none bg-mint text-on-accent hover:opacity-90',
              )}
            >
              {SENS.find((o) => o.id === sens)!.verbe} {valeur > 0 ? euro(valeur) : ''}
            </Button>
          </div>
        ) : (
          /* Choix du poste : recherche d'abord, liste ensuite. */
          <div className="flex flex-col gap-3">
            <label className="relative">
              <span className="sr-only">Rechercher un poste</span>
              {/*
                Pas de focus automatique : ouvrir le panneau faisait surgir le
                clavier par-dessus la liste des postes, qu'on venait justement
                regarder. Le clavier apparaît quand on touche le champ.
              */}
              <input
                value={recherche}
                onChange={(event) => setRecherche(event.target.value)}
                placeholder={
                  sens === 'rentree'
                    ? 'Rechercher : salaire, prime, allocation…'
                    : 'Rechercher : courses, essence, loyer…'
                }
                className="w-full rounded-xl border border-line bg-surface py-3 pl-10 pr-4 text-ink outline-none focus:border-brand"
              />
              <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-ink-muted">
                <Icon name="Search" size={17} />
              </span>
            </label>

            {resultats.length === 0 ? (
              <p className="py-6 text-center text-[0.86rem] text-ink-muted">
                {sens === 'rentree'
                  ? 'Aucune source de revenu ne correspond. Essayez « salaire », « aide », « pension ».'
                  : 'Aucun poste ne correspond. Essayez le nom de la famille — « logement », « santé ».'}
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {resultats.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setChoisie(c.id)}
                      className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface p-2.5 text-left transition hover:border-brand hover:bg-brand-soft"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-ink-soft">
                        <Icon name={c.icon} size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.88rem] font-medium leading-snug text-ink">{c.label}</span>
                        <span className="block truncate text-[0.72rem] text-ink-muted">
                          {FAMILY_META[c.family].label}
                        </span>
                      </span>
                      <Icon name="ChevronRight" size={15} className="shrink-0 text-ink-muted" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </motion.div>
  )
}

/** Enveloppe d'animation, pour que la fermeture ait lieu. */
export function PanneauOperation({
  ouvert,
  month,
  onClose,
}: {
  ouvert: boolean
  month: string
  onClose: () => void
}) {
  return <AnimatePresence>{ouvert && <AjouterOperation month={month} onClose={onClose} />}</AnimatePresence>
}
