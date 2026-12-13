import { Fragment, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import clsx from 'clsx'
import { useApp } from '../store/useApp'
import {
  CATEGORIES,
  CATEGORY_BY_ID,
  FAMILY_META,
  FAMILY_ORDER,
  FLOW_META,
  FLOW_ORDER,
  categoriesOf,
} from '../domain/categories'
import {
  plannedTotalsByFlow,
  pocketBalance,
  pocketCategoryId,
  repartitionPrevue,
  summarize,
  totalsByFlow,
} from '../domain/budget'
import { Button, Card, Chip } from '../components/ui/primitives'
import { TONE } from '../components/ui/tone'
import { Icon } from '../components/Icon'
import { Confetti } from '../components/Confetti'
import { BudgetVsReal } from '../components/BudgetVsReal'
import { ReferenceCard } from '../components/ReferenceCard'
import { TagPicker } from '../components/TagPicker'
import { PanneauOperation } from '../components/AjouterOperation'
import { useLecon } from '../lib/useLecon'
import { burst } from '../lib/wow'
import { aUnePrevision, ecartsNotables, favorable, previsionDuMois } from '../domain/previsions'
import { addMonths, euro, euroSigned, monthKey, monthLabel } from '../lib/format'
import { lineKey } from '../domain/types'
import type { BudgetLine, Flow } from '../domain/types'

const MOODS: { value: 1 | 2 | 3 | 4 | 5; label: string; icon: string }[] = [
  { value: 1, label: 'Très tendu', icon: 'TrendingDown' },
  { value: 2, label: 'Serré', icon: 'Scale' },
  { value: 3, label: 'Correct', icon: 'Leaf' },
  { value: 4, label: 'Confortable', icon: 'Sun' },
  { value: 5, label: 'Serein', icon: 'Sparkles' },
]

export function MonthEntry() {
  const budgets = useApp((s) => s.budgets)
  const setLine = useApp((s) => s.setLine)
  const setPlanned = useApp((s) => s.setPlanned)
  const ensureMonth = useApp((s) => s.ensureMonth)
  const closeMonth = useApp((s) => s.closeMonth)
  const reopenMonth = useApp((s) => s.reopenMonth)
  const pushToast = useApp((s) => s.pushToast)
  const setLineDetails = useApp((s) => s.setLineDetails)
  const addExtraLine = useApp((s) => s.addExtraLine)
  const removeLine = useApp((s) => s.removeLine)
  const planned = useApp((s) => s.planned)
  const retired = useApp((s) => s.retired)
  const referenceMonth = useApp((s) => s.referenceMonth)
  const tags = useApp((s) => s.tags)
  const goals = useApp((s) => s.goals)
  const pockets = useApp((s) => s.pockets)

  const live = monthKey(new Date())
  const fallback = budgets.some((b) => b.month === live) ? live : (budgets[budgets.length - 1]?.month ?? live)
  const [month, setMonth] = useState(fallback)
  const [openFlow, setOpenFlow] = useState<Flow | null>('income')
  /**
   * Vue courante. Le cahier des charges en décrit deux : « Budget prévu »
   * pour organiser avant, « Budget réel » pour suivre pendant. Un mois
   * clôturé n'a plus rien à organiser : il s'ouvre sur le réel.
   */
  const [vue, setVue] = useState<'prevu' | 'reel'>('reel')
  const [closing, setClosing] = useState(false)
  const [celebrate, setCelebrate] = useState(false)
  /** Ligne dont le volet étiquettes / ponctuel est ouvert. */
  const [detailFor, setDetailFor] = useState<string | null>(null)
  /** Explication de l'écart aux prévisions, saisie à la clôture. */
  const [noteEcart, setNoteEcart] = useState('')
  const [operation, setOperation] = useState(false)

  const budget = budgets.find((b) => b.month === month)
  const summary = summarize(budget, month)
  const previous = budgets.find((b) => b.month === addMonths(month, -1))

  /*
   * Écarts entre ce qui était prévu et ce qui a été vécu. Ils ne servent qu'à
   * la clôture : c'est le seul moment où l'on sait que le mois est complet, et
   * donc le seul où la question a un sens.
   */
  const prevu = previsionDuMois(month, { budgets, referenceMonth, retired, planned })
  const ecarts = aUnePrevision(prevu) ? ecartsNotables(prevu, summary.totals) : []
  const locked = budget?.closed ?? false

  /*
   * Lignes saisies mais jamais pointées.
   *
   * Un montant posé sur une charge dit « voilà ce que ça coûte », pas
   * « c'est réglé » : tant que la ligne n'est pas pointée, elle ne compte
   * pas dans le disponible à ce jour. L'écart entre les deux chiffres est
   * incompréhensible si rien ne signale ce qui reste à pointer — d'où le
   * rappel, discret pendant le mois, et insistant au moment de clôturer.
   */
  const aPointer = (budget?.lines ?? []).filter((line) => {
    const flow = CATEGORY_BY_ID[line.categoryId]?.flow
    return (
      line.amount > 0 &&
      !line.paid &&
      (flow === 'charge' || flow === 'debt' || flow === 'provision' || flow === 'saving')
    )
  })
  const aPointerParPoste = (flow: Flow) =>
    aPointer.filter((line) => CATEGORY_BY_ID[line.categoryId]?.flow === flow).length

  /*
   * Les leçons de cet écran. Elles ne partent pas à l'arrivée sur la page
   * mais au premier geste qui les rend utiles : la bascule prévu/réel dès
   * qu'il y a quelque chose à comparer, le pointage à la première somme
   * saisie sur une charge, la clôture quand le mois est assez rempli pour
   * être archivé.
   */
  useLecon('prevuReel', !locked)
  useLecon('pointage', aPointer.length > 0 && vue === 'reel')
  useLecon('cloture', !locked && aPointer.length === 0 && (budget?.lines.length ?? 0) >= 3)

  // Une catégorie peut porter plusieurs lignes : son montant est leur somme.
  const amountOf = (categoryId: string) =>
    (budget?.lines ?? [])
      .filter((line) => line.categoryId === categoryId)
      .reduce((sum, line) => sum + line.amount, 0)

  /** Objectif alimenté par une catégorie d'épargne, s'il existe. */
  const goalFor = (categoryId: string) => {
    const pocket = pockets.find((p) => pocketCategoryId(p.id) === categoryId)
    if (!pocket) return null
    const goal = goals.find((g) => g.pocketId === pocket.id)
    if (!goal) return null
    return { goal, balance: pocketBalance(pocket, budgets) }
  }

  const filledCount = budget?.lines.length ?? 0
  const repartition = repartitionPrevue(budget)
  const prevuParPoste = plannedTotalsByFlow(budget)

  /*
   * Reste à vivre, tel qu'il apparaît dans la liste : ce qui reste une fois
   * déduits les postes affichés avant lui — charges, enveloppes, dettes. Il
   * suit la vue, sinon le repère contredirait les chiffres au-dessus de lui.
   */
  const source = vue === 'prevu' ? prevuParPoste : summary.totals
  const resteAVivre = source.income - source.charge - source.envelope - source.debt

  function copyPrevious() {
    if (!previous || locked) return
    ensureMonth(month)
    let copied = 0
    for (const line of previous.lines) {
      const category = CATEGORY_BY_ID[line.categoryId]
      if (!category) continue
      // On ne reconduit que ce qui est stable d'un mois sur l'autre : ni les
      // envies, ni les dépenses marquées ponctuelles, ni les charges que
      // l'utilisateur a déclarées « plus d'actualité ».
      if (category.flow === 'envelope') continue
      if (line.categoryId === 'inc_carryover') continue
      if (line.oneOff) continue
      if (retired[line.categoryId]) continue
      if (amountOf(line.categoryId) > 0) continue
      setLine(month, line.categoryId, line.amount)
      copied += 1
    }
    pushToast({
      title: `${copied} lignes reprises`,
      detail: `Depuis ${monthLabel(previous.month)} — ajustez ce qui a changé`,
      tone: 'mint',
      icon: 'Undo2',
    })
  }

  function handleClose(mood: 1 | 2 | 3 | 4 | 5) {
    closeMonth(month, mood, noteEcart.trim() || undefined)
    setNoteEcart('')
    setClosing(false)
    setCelebrate(true)
    window.setTimeout(() => setCelebrate(false), 2600)
  }

  return (
    <div className="flex flex-col gap-5">
      <PanneauOperation ouvert={operation} month={month} onClose={() => setOperation(false)} />

      <header className="flex flex-wrap items-end justify-between gap-4">
        {/*
          Le sélecteur de mois est le seul objet de sa ligne sur un écran
          étroit : collé à gauche, il semblait avoir perdu son voisin. Il se
          centre tant que la largeur ne donne rien d'autre à aligner — même
          traitement que le sélecteur d'année.
        */}
        <div className="w-full min-w-0 text-center sm:w-auto sm:text-left">
          <p className="eyebrow">Saisie mensuelle</p>
          {/* La puce d'état passe à la ligne plutôt que de pousser le sélecteur
              de mois hors de l'écran sur les petites largeurs. */}
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <button
              type="button"
              onClick={() => setMonth(addMonths(month, -1))}
              className="grid size-8 place-items-center rounded-lg border border-line text-ink-soft transition hover:bg-surface-2"
              aria-label="Mois précédent"
            >
              <Icon name="ChevronLeft" size={16} />
            </button>
            <h1 className="min-w-[9.5rem] text-center font-display text-[1.7rem] capitalize leading-tight text-ink">
              {monthLabel(month)}
            </h1>
            <button
              type="button"
              onClick={() => {
                const target = addMonths(month, 1)
                setMonth(target)
                ensureMonth(target)
              }}
              className="grid size-8 place-items-center rounded-lg border border-line text-ink-soft transition hover:bg-surface-2"
              aria-label="Mois suivant"
            >
              <Icon name="ChevronRight" size={16} />
            </button>
          </div>
          {/*
            L'état du mois sur sa propre ligne. Posé à côté du sélecteur, il
            le poussait de côté : le nom du mois n'était plus au milieu de
            l'écran, il était au milieu de ce qui restait.
          */}
          <p className="mt-2">
            {locked ? (
              <Chip tone="mint" icon="Lock">
                Clôturé
              </Chip>
            ) : (
              <Chip tone="amber" icon="PenLine">
                En cours
              </Chip>
            )}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center justify-center gap-2 sm:w-auto sm:justify-end">
          {previous && !locked && (
            <Button
              variant="outline"
              icon="Undo2"
              className="w-full sm:w-auto"
              onClick={copyPrevious}
            >
              Reprendre {monthLabel(previous.month).split(' ')[0]}
            </Button>
          )}
          {/*
            Sur un écran étroit, l'action du mois prend toute la largeur :
            un bouton de la taille de son libellé, posé au bout d'une ligne,
            ne se lisait pas comme une action.
          */}
          {locked ? (
            <Button
              variant="outline"
              icon="RotateCcw"
              className="w-full sm:w-auto"
              onClick={() => reopenMonth(month)}
            >
              Rouvrir le mois
            </Button>
          ) : (
            <Button
              icon="BookCheck"
              className="w-full sm:w-auto"
              onClick={() => setClosing(true)}
              disabled={filledCount === 0}
              data-lecon="cloture"
            >
              Clôturer {monthLabel(month).split(' ')[0]}
            </Button>
          )}
        </div>
      </header>

      {/*
        Bascule entre les deux vues du cahier des charges. Elles ne montrent
        pas les mêmes chiffres parce qu'elles ne répondent pas à la même
        question : « comment je répartis ? » avant le mois, « où j'en suis ? »
        pendant.
      */}
      <div className="flex gap-1.5 rounded-full border border-line bg-surface-2 p-1" data-lecon="prevu-reel">
        {([
          { id: 'prevu' as const, label: 'Budget prévu' },
          { id: 'reel' as const, label: 'Budget réel' },
        ]).map((onglet) => (
          <button
            key={onglet.id}
            type="button"
            onClick={() => setVue(onglet.id)}
            aria-pressed={vue === onglet.id}
            className={clsx(
              'flex-1 rounded-full px-4 py-2 text-[0.88rem] font-semibold transition',
              vue === onglet.id ? 'bg-brand text-on-accent shadow-soft' : 'text-ink-soft hover:text-ink',
            )}
          >
            {onglet.label}
          </button>
        ))}
      </div>

      {/* Le geste du quotidien, à portée depuis la vue réelle. */}
      {vue === 'reel' && !locked && (
        <Button icon="Plus" full onClick={() => setOperation(true)}>
          Ajouter une opération
        </Button>
      )}

      <div className="relative">
        {celebrate && <Confetti />}
        <div className="grid grid-cols-3 gap-2.5">
          {(vue === 'prevu'
            ? [
                { label: 'Revenus prévus', valeur: repartition.revenus, tone: 'mint' as const },
                { label: 'Budget réparti', valeur: repartition.reparti, tone: 'indigo' as const },
                {
                  label: 'Reste à répartir',
                  valeur: repartition.resteARepartir,
                  // Un reste négatif, c'est un budget qui promet plus qu'il ne
                  // reçoit : il doit se voir.
                  tone: repartition.resteARepartir < 0 ? ('berry' as const) : ('brand' as const),
                },
              ]
            : [
                { label: 'Revenus reçus', valeur: summary.totals.income, tone: 'mint' as const },
                {
                  label: 'Disponible à ce jour',
                  valeur: summary.available,
                  tone: summary.available < 0 ? ('berry' as const) : ('brand' as const),
                  aide: 'Selon les montants enregistrés',
                },
                {
                  label: 'Reste estimé en fin de mois',
                  valeur: summary.endOfMonth,
                  tone: summary.endOfMonth < 0 ? ('berry' as const) : ('indigo' as const),
                  aide: 'Selon les prévisions restantes',
                },
              ]
          ).map((bloc) => (
            <div
              key={bloc.label}
              className={clsx('rounded-2xl border p-3', TONE[bloc.tone].bg, TONE[bloc.tone].border)}
            >
              <p className="text-[0.64rem] font-semibold uppercase leading-tight tracking-wider text-ink-muted">
                {bloc.label}
              </p>
              <p className={clsx('tabular mt-1 font-display text-xl leading-none', TONE[bloc.tone].deep)}>
                {euro(bloc.valeur)}
              </p>
              {'aide' in bloc && bloc.aide && (
                <p className="mt-1 text-[0.62rem] leading-tight text-ink-muted">{bloc.aide}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Le comparatif détaillé n'a de sens qu'une fois le mois entamé. */}
      {vue === 'reel' && <BudgetVsReal month={month} summary={summary} />}

      <ReferenceCard month={month} />

      {/* Le calendrier a prévu des éléments pour ce mois : un geste les pose. */}
      {(() => {
        if (locked) return null
        const lignes = budget?.lines ?? []
        // Un élément déjà couvert ne se repropose pas : même intitulé, ou même
        // montant sur la même catégorie — le loyer saisi à la main compte.
        const attendus = planned.filter(
          (item) =>
            (item.recurrence === 'monthly' || item.month === month) &&
            !lignes.some(
              (l) =>
                l.label === item.label ||
                (l.categoryId === item.categoryId && l.amount === item.amount),
            ),
        )
        if (attendus.length === 0) return null
        const totalAttendu = attendus.reduce((sum, item) => sum + item.amount, 0)
        return (
          <Card>
            <div className="px-5 py-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-soft text-amber-deep">
                  <Icon name="CalendarDays" size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.9rem] font-semibold text-ink">
                    Prévu au calendrier pour {monthLabel(month)}
                  </span>
                  <span className="tabular block text-[0.75rem] text-ink-muted">
                    {attendus.length} élément(s) · {euro(totalAttendu)} au total
                  </span>
                </span>
                <Button
                  size="sm"
                  icon="CalendarCheck"
                  onClick={(event) => {
                    burst(event.currentTarget as HTMLElement, ['amber', 'mint'])
                    for (const item of attendus) addExtraLine(month, item.categoryId, item.label, item.amount)
                    pushToast({ title: 'Mois prérempli', detail: `${attendus.length} ligne(s) posée(s)`, tone: 'amber', icon: 'CalendarCheck' })
                  }}
                >
                  Tout préremplir
                </Button>
              </div>
              {/* Le détail : chaque élément prévu, son poste et son montant. */}
              <ul className="mt-3 flex flex-col gap-1.5">
                {attendus.map((item) => {
                  const category = CATEGORY_BY_ID[item.categoryId]
                  return (
                    <li key={item.id} className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3 py-2">
                      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface text-ink-soft">
                        <Icon name={category?.icon ?? 'CalendarDays'} size={13} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.85rem] font-medium leading-snug text-ink">{item.label}</span>
                        <span className="block text-[0.7rem] leading-snug text-ink-muted">
                          {category?.label ?? 'Poste'} · {item.recurrence === 'monthly' ? 'chaque mois' : 'ponctuel'}
                        </span>
                      </span>
                      <span className="tabular shrink-0 text-[0.85rem] font-semibold text-ink">{euro(item.amount)}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          </Card>
        )
      })()}

      {/* Sections de saisie */}
      <div className="flex flex-col gap-3">
        {FLOW_ORDER.map((flow) => {
          const meta = FLOW_META[flow]
          const total = totalsByFlow(budget)[flow]
          const isOpen = openFlow === flow
          const categories = categoriesOf(flow)
          // Chaque catégorie affiche toutes ses lignes ; une catégorie
          // récurrente sans ligne garde une rangée vide, prête à saisir.
          const groups = categories
            .map((category) => ({
              category,
              catLines: (budget?.lines ?? []).filter((l) => l.categoryId === category.id),
            }))
            .filter(({ category, catLines }) => catLines.length > 0 || category.recurring)
          // Le menu déroulant ne propose que les postes absents de la liste :
          // une ligne de plus sous un poste déjà présent s'ajoute avec son « + ».
          const disponibles = categories.filter(
            (category) =>
              category.id !== 'inc_carryover' &&
              !category.recurring &&
              (budget?.lines ?? []).every((l) => l.categoryId !== category.id),
          )
          const filled = (budget?.lines ?? []).filter(
            (l) => CATEGORY_BY_ID[l.categoryId]?.flow === flow && l.amount > 0,
          ).length

          return (
            <Fragment key={flow}>
            <Card>
              <button
                type="button"
                onClick={() => setOpenFlow(isOpen ? null : flow)}
                className="grid w-full grid-cols-[2.5rem_minmax(0,1fr)_auto_1.0625rem] items-center gap-x-3 gap-y-1 px-5 py-4 text-left"
                aria-expanded={isOpen}
              >
                <span className={clsx('grid size-10 shrink-0 place-items-center rounded-xl', TONE[meta.tone].bg, TONE[meta.tone].text)}>
                  <Icon name={meta.icon} size={19} />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-[1.05rem] leading-tight text-ink">{meta.label}</span>
                </span>
                <span className={clsx('tabular font-display text-xl', TONE[meta.tone].text)}>
                  {euro(vue === 'prevu' ? prevuParPoste[flow] : total)}
                </span>
                <Icon name={isOpen ? 'ChevronDown' : 'ChevronRight'} size={17} className="text-ink-muted" />

                {/*
                  Le sous-titre descend sur sa propre rangée, sur toute la
                  largeur. Coincé entre le titre et le montant, il n'avait la
                  place que de la moitié de « Prévu : 991 € · À payer : 0 € »,
                  et se faisait couper au milieu d'un chiffre.
                */}
                <span className="col-start-2 col-end-5 -mt-1 text-[0.76rem] leading-snug text-ink-muted">
                  {vue === 'prevu'
                    ? meta.hint
                    : prevuParPoste[flow] > 0
                      ? /* « Prévu : 1 500 € · À payer : 430 € », comme la
                           maquette. Au-delà du prévu, le mot change : une
                           sortie qui dépasse est un dépassement, un revenu
                           qui dépasse est une bonne nouvelle. */
                        `Prévu : ${euro(prevuParPoste[flow])} · ${
                          prevuParPoste[flow] - total >= 0
                            ? `${flow === 'income' ? 'À recevoir' : 'À payer'} : ${euro(prevuParPoste[flow] - total)}`
                            : flow === 'income'
                              ? `Reçu en plus : ${euro(total - prevuParPoste[flow])}`
                              : `Dépassé de ${euro(total - prevuParPoste[flow])}`
                        }`
                      : `${filled} ligne(s) saisie(s)`}
                </span>

                {vue === 'reel' && aPointerParPoste(flow) > 0 && (
                  <span className="col-start-2 col-end-5 flex">
                    <span className="chip bg-amber-soft text-amber-deep">
                      <Icon name="AlertCircle" size={12} />
                      {aPointerParPoste(flow)} ligne{aPointerParPoste(flow) > 1 ? 's' : ''} à pointer
                    </span>
                  </span>
                )}
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-line px-5 py-4">
                      <ul className="flex flex-col gap-1">
                        {groups.map(({ category, catLines }) => {
                          const groupRows: (BudgetLine | undefined)[] = catLines.length > 0 ? catLines : [undefined]
                          return (
                            <Fragment key={category.id}>
                            {groupRows.map((line) => {
                          const rowKey = line ? lineKey(line) : category.id
                          const linked = category.flow === 'saving' ? goalFor(category.id) : null
                          const detailOpen = detailFor === rowKey
                          // Le report est écrit par la clôture du mois
                          // précédent : il se lit, il ne se saisit pas.
                          const auto = category.id === 'inc_carryover'
                          const payable = category.flow === 'charge' || category.flow === 'debt' || category.flow === 'saving'
                          return (
                          <li key={rowKey} className="border-b border-line/60 py-2.5 last:border-0">
                          {/*
                            Grille à trois colonnes, et non une rangée souple.
                            Le montant tombe toujours au même endroit, quelle
                            que soit la longueur du libellé — c'est ce qui
                            permet de lire une colonne de chiffres plutôt
                            qu'une suite de lignes désalignées. Le libellé,
                            lui, passe à la ligne au lieu d'être tronqué :
                            « Loyer / crédit immo… » ne dit rien.
                          */}
                          <div className="grid grid-cols-[1.75rem_minmax(0,1fr)_6rem] items-start gap-x-2.5 gap-y-1.5">
                            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 text-ink-soft">
                              <Icon name={category.icon} size={14} />
                            </span>

                            <span className="min-w-0">
                              {/*
                                Quand une catégorie porte plusieurs lignes,
                                l'intitulé est le seul moyen de les distinguer :
                                il se modifie directement ici. Une ligne unique
                                garde son simple nom, pour ne pas alourdir le
                                cas courant.
                              */}
                              {line && catLines.length > 1 && !locked ? (
                                <input
                                  value={line.label ?? ''}
                                  placeholder={category.label}
                                  aria-label={`Intitulé de cette ligne « ${category.label} »`}
                                  onChange={(event) =>
                                    setLineDetails(month, rowKey, { label: event.target.value || undefined })
                                  }
                                  className="w-full rounded-md border border-transparent bg-transparent text-[0.88rem] font-medium leading-snug text-ink outline-none transition hover:border-line focus:border-brand"
                                />
                              ) : (
                                <label
                                  htmlFor={`in-${rowKey}`}
                                  className="block text-[0.88rem] font-medium leading-snug text-ink"
                                >
                                  {line?.label ?? category.label}
                                </label>
                              )}

                              {linked ? (
                                <span className="tabular mt-0.5 block text-[0.72rem] leading-snug text-amber-deep">
                                  → « {linked.goal.label} » · {euro(linked.balance)} / {euro(linked.goal.targetAmount)}
                                </span>
                              ) : line?.label ? (
                                <span className="mt-0.5 block text-[0.72rem] leading-snug text-ink-muted">
                                  {category.label}
                                </span>
                              ) : (
                                category.hint && (
                                  <span className="mt-0.5 block text-[0.72rem] leading-snug text-ink-muted">
                                    {category.hint}
                                  </span>
                                )
                              )}

                              {/* Prévu de la ligne, en vue réelle : la
                                  comparaison se lit sous le libellé, pas dans
                                  une colonne de plus. */}
                              {vue === 'reel' && line?.planned !== undefined && (
                                <span className="tabular mt-0.5 block text-[0.72rem] leading-snug text-ink-muted">
                                  Prévu {euro(line.planned)}
                                  {line.amount !== line.planned && (
                                    <span
                                      className={clsx(
                                        'ml-1 font-semibold',
                                        favorable(category.flow, line.amount - line.planned)
                                          ? 'text-mint-deep'
                                          : 'text-berry-deep',
                                      )}
                                    >
                                      {euroSigned(line.amount - line.planned)}
                                    </span>
                                  )}
                                </span>
                              )}

                              {((line?.tagIds?.length ?? 0) > 0 || line?.oneOff) && (
                                <span className="mt-1 flex flex-wrap items-center gap-1">
                                  {line?.oneOff && (
                                    <span className="chip bg-surface-3 px-1.5 py-0 text-[0.62rem] text-ink-soft">
                                      <Icon name="Zap" size={9} />
                                      ponctuel
                                    </span>
                                  )}
                                  {line?.tagIds?.map((tagId) => {
                                    const tag = tags.find((t) => t.id === tagId)
                                    if (!tag) return null
                                    return (
                                      <span
                                        key={tagId}
                                        className={clsx('chip px-1.5 py-0 text-[0.62rem]', TONE[tag.tone].bg, TONE[tag.tone].deep)}
                                      >
                                        {tag.label}
                                      </span>
                                    )
                                  })}
                                </span>
                              )}
                            </span>

                            {/* Colonne du montant : largeur fixe, toujours
                                alignée d'une ligne à l'autre. */}
                            <span className="relative">
                              <input
                                id={`in-${rowKey}`}
                                type="number"
                                inputMode="decimal"
                                min={0}
                                step={1}
                                disabled={locked || auto}
                                value={(vue === 'prevu' ? line?.planned : line?.amount) || ''}
                                placeholder={
                                  vue === 'reel' && line?.planned !== undefined ? String(line.planned) : '0'
                                }
                                onChange={(event) => {
                                  const valeur = Math.max(0, Number(event.target.value))
                                  if (vue === 'prevu') setPlanned(month, category.id, valeur, line?.key)
                                  else setLine(month, category.id, valeur, line?.key)
                                }}
                                className={clsx(
                                  'tabular w-full rounded-xl border bg-surface py-2 pl-2 pr-6 text-right text-[0.9rem] text-ink outline-none transition',
                                  'disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-ink-muted',
                                  (vue === 'prevu' ? (line?.planned ?? 0) : (line?.amount ?? 0)) > 0
                                    ? 'border-line-strong'
                                    : 'border-line',
                                  'focus:border-brand',
                                )}
                              />
                              <span className="pointer-events-none absolute inset-y-0 right-2 grid place-items-center text-[0.8rem] text-ink-muted">
                                €
                              </span>
                            </span>

                            {/*
                              Les actions passent sous la ligne, à droite, en
                              icônes nues. Elles occupaient trois carrés bordés
                              dans la rangée principale : près de la moitié de
                              la largeur d'un téléphone, prise à ce qu'on vient
                              lire.
                            */}
                            {line && !auto && (
                              <span className="col-start-2 col-end-4 -mt-0.5 flex items-center justify-end gap-1">
                                {payable && line.amount > 0 && (
                                  <button
                                    type="button"
                                    disabled={locked}
                                    onClick={(event) => {
                                      if (!line.paid) burst(event.currentTarget, ['mint'], 8)
                                      setLineDetails(month, rowKey, { paid: !line.paid })
                                    }}
                                    data-lecon={!line.paid ? 'pointage' : undefined}
                                    aria-pressed={line.paid ?? false}
                                    aria-label={line.paid ? 'Payé — toucher pour annuler' : 'Marquer comme payé'}
                                    className={clsx(
                                      'flex h-7 items-center gap-1 rounded-full px-2 text-[0.7rem] font-semibold transition',
                                      line.paid
                                        ? 'bg-mint-soft text-mint-deep'
                                        : 'bg-amber-soft text-amber-deep animate-pointer hover:bg-amber-soft',
                                    )}
                                  >
                                    <Icon name={line.paid ? 'Check' : 'Banknote'} size={12} />
                                    {line.paid ? 'Payé' : 'À payer'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setDetailFor(detailOpen ? null : rowKey)}
                                  aria-expanded={detailOpen}
                                  aria-label={`Détails de ${line.label ?? category.label}`}
                                  className={clsx(
                                    'grid size-7 place-items-center rounded-full transition',
                                    detailOpen || (line.tagIds?.length ?? 0) > 0 || line.oneOff
                                      ? 'bg-brand-soft text-brand-deep'
                                      : 'text-ink-muted hover:bg-surface-2 hover:text-ink',
                                  )}
                                >
                                  <Icon name="Tag" size={13} />
                                </button>
                                {!locked && (
                                  <button
                                    type="button"
                                    onClick={() => removeLine(month, rowKey)}
                                    aria-label={`Retirer ${line.label ?? category.label}`}
                                    title="Retirer cette ligne"
                                    className="grid size-7 place-items-center rounded-full text-ink-muted transition hover:bg-berry-soft hover:text-berry-deep"
                                  >
                                    <Icon name="X" size={13} />
                                  </button>
                                )}
                              </span>
                            )}
                          </div>

                          {line && detailOpen && (
                            <div className="ml-11 mt-2 flex flex-col gap-2.5 rounded-xl border border-line bg-surface-2 p-3">
                              <label className="flex items-center gap-2 text-[0.78rem] text-ink-soft">
                                Intitulé
                                <input
                                  value={line.label ?? ''}
                                  placeholder={category.label}
                                  disabled={locked}
                                  onChange={(event) =>
                                    setLineDetails(month, rowKey, { label: event.target.value || undefined })
                                  }
                                  className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-[0.82rem] text-ink outline-none focus:border-brand"
                                />
                              </label>
                              <TagPicker
                                selected={line.tagIds ?? []}
                                disabled={locked}
                                onToggle={(tagId) => {
                                  const current = line.tagIds ?? []
                                  setLineDetails(month, rowKey, {
                                    tagIds: current.includes(tagId)
                                      ? current.filter((id) => id !== tagId)
                                      : [...current, tagId],
                                  })
                                }}
                              />
                              {category.flow !== 'income' && (
                                <label className="flex cursor-pointer items-center gap-2 text-[0.78rem] text-ink-soft">
                                  <input
                                    type="checkbox"
                                    disabled={locked}
                                    checked={line.oneOff ?? false}
                                    onChange={(event) =>
                                      setLineDetails(month, rowKey, { oneOff: event.target.checked })
                                    }
                                    className="size-4 accent-[var(--c-brand)]"
                                  />
                                  Dépense ponctuelle — ne sera pas attendue le mois prochain
                                </label>
                              )}
                            </div>
                          )}
                          </li>
                          )
                        })}
                            {/*
                              Le « + » qui ajoute une deuxième ligne sous un
                              poste — un deuxième loyer, un deuxième crédit.
                              Il reste discret et ne s'affiche que sous une
                              catégorie déjà servie : répété en pleine largeur
                              sous chacune, il doublait la hauteur de la liste
                              pour un geste rare.
                            */}
                            {!locked && catLines.length > 0 && category.id !== 'inc_carryover' && (
                              <li className="-mt-1 pb-1.5 pl-[2.25rem]">
                                <button
                                  type="button"
                                  onClick={() => addExtraLine(month, category.id)}
                                  aria-label={`Ajouter une deuxième ligne sous ${category.label}`}
                                  title={`Ajouter une deuxième ligne sous ${category.label}`}
                                  className="flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[0.7rem] font-medium text-ink-muted transition hover:bg-surface-2 hover:text-brand-deep"
                                >
                                  <Icon name="Plus" size={11} />
                                  Une autre ligne
                                </button>
                              </li>
                            )}
                            </Fragment>
                          )
                        })}
                      </ul>

                      {!locked && disponibles.length > 0 && (
                        <div className="mt-3 border-t border-line pt-3">
                          <label className="flex items-center gap-2 text-[0.78rem] text-ink-muted">
                            <Icon name="Plus" size={14} />
                            Ajouter une ligne
                            <select
                              className="ml-auto max-w-[14rem] rounded-lg border border-line bg-surface px-3 py-1.5 text-[0.82rem] text-ink outline-none focus:border-brand"
                              value=""
                              onChange={(event) => {
                                if (event.target.value) addExtraLine(month, event.target.value)
                              }}
                            >
                              <option value="">Choisir…</option>
                              {/* Groupés par famille : une liste à plat de
                                  plusieurs dizaines d'entrées ne se parcourt
                                  pas. */}
                              {FAMILY_ORDER.map((famille) => {
                                const postes = disponibles.filter((c) => c.family === famille)
                                if (postes.length === 0) return null
                                return (
                                  <optgroup key={famille} label={FAMILY_META[famille].label}>
                                    {postes.map((category) => (
                                      <option key={category.id} value={category.id}>
                                        {category.label}
                                      </option>
                                    ))}
                                  </optgroup>
                                )
                              })}
                            </select>
                          </label>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>

            {/*
              Deux repères, aux deux endroits où l'on a besoin de savoir où
              l'on en est. Après les dettes, parce que tout ce qui précède est
              subi : c'est à partir de là qu'on choisit. Après l'épargne,
              parce que c'est le dernier mot du mois.
            */}
            {flow === 'debt' && (
              <SousTotal
                label="Reste à vivre"
                detail="Une fois charges, enveloppes et dettes déduites"
                valeur={resteAVivre}
                tone="brand"
              />
            )}
            {flow === 'saving' && (
              <SousTotal
                label={vue === 'prevu' ? 'Reste à répartir' : 'Reste estimé en fin de mois'}
                detail={
                  vue === 'prevu'
                    ? 'Ce que votre budget n’a pas encore affecté'
                    : 'Une fois tout ce qui est prévu honoré'
                }
                valeur={vue === 'prevu' ? repartition.resteARepartir : summary.endOfMonth}
                tone="mint"
              />
            )}
            </Fragment>
          )
        })}
      </div>

      {/* Ce que racontent les étiquettes du mois */}
      {(() => {
        const parTag = tags
          .map((tag) => ({
            tag,
            total: (budget?.lines ?? [])
              .filter((line) => line.tagIds?.includes(tag.id))
              .reduce((sum, line) => sum + line.amount, 0),
          }))
          .filter((entry) => entry.total > 0)
          .sort((a, b) => b.total - a.total)
        if (parTag.length === 0) return null
        return (
          <Card>
            <div className="flex flex-wrap items-center gap-3 px-5 py-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-orchid-soft text-orchid-deep">
                <Icon name="Tag" size={17} />
              </span>
              <span className="text-[0.9rem] font-semibold text-ink">Vos étiquettes ce mois-ci</span>
              <span className="ml-auto flex flex-wrap gap-1.5">
                {parTag.map(({ tag, total }) => (
                  <span key={tag.id} className={clsx('chip', TONE[tag.tone].bg, TONE[tag.tone].deep)}>
                    <span className={clsx('size-1.5 rounded-full', TONE[tag.tone].solid)} />
                    {tag.label}
                    <span className="tabular font-bold">{euro(total)}</span>
                  </span>
                ))}
              </span>
            </div>
          </Card>
        )
      })()}

      <p className="px-1 text-[0.78rem] leading-relaxed text-ink-muted">
        {CATEGORIES.length} catégories disponibles. Les charges marquées comme récurrentes restent affichées d’un mois
        sur l’autre, même vides, pour que rien ne soit oublié.
      </p>

      {/*
        Le même geste, à la fin de la page. L'en-tête part au défilement dès
        qu'on entre dans la saisie : qui arrive au bas de son mois, ayant tout
        pointé, doit y trouver la suite sans remonter la chercher.
      */}
      {locked ? (
        <Card>
          {/*
            Le bouton passe sous le texte sur un écran étroit. Posé à côté,
            il ne laissait au libellé que quelques caractères par ligne.
          */}
          <div className="px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint-soft text-mint-deep">
                <Icon name="BookCheck" size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.95rem] font-semibold text-ink">
                  {monthLabel(month)} est clôturé
                </span>
                <span className="block text-[0.8rem] leading-snug text-ink-soft">
                  Il est rangé dans votre historique. Rouvrez-le si une ligne manque.
                </span>
              </span>
            </div>
            <div className="mt-3.5">
              <Button variant="outline" full icon="RotateCcw" onClick={() => reopenMonth(month)}>
                Rouvrir le mois
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="brand-gradient h-1" aria-hidden />
          <div className="px-5 py-5">
            <p className="eyebrow">Terminer le mois</p>
            <h2 className="mt-1 font-display text-[1.3rem] leading-tight text-ink">
              Clôturer {monthLabel(month)}
            </h2>
            <p className="mt-1.5 text-[0.85rem] leading-relaxed text-ink-soft">
              {filledCount === 0
                ? 'Saisissez au moins une ligne : il n’y a encore rien à figer.'
                : aPointer.length > 0
                  ? `Le mois sera figé et rejoindra votre historique. Il reste ${aPointer.length} ligne${aPointer.length > 1 ? 's' : ''} à pointer — vous pourrez les marquer payées juste avant.`
                  : 'Tout est pointé. Le mois sera figé, rejoindra votre historique et ouvrira votre bilan — et il se rouvre à tout moment.'}
            </p>
            <div className="mt-4">
              <Button
                size="lg"
                full
                icon="BookCheck"
                onClick={() => setClosing(true)}
                disabled={filledCount === 0}
              >
                Clôturer {monthLabel(month)}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Clôture du mois */}
      <AnimatePresence>
        {closing && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-[rgb(0_0_0/0.45)] p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setClosing(false)}
          >
            <motion.div
              className="card w-full max-w-md p-6"
              initial={{ scale: 0.94, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(event) => event.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Clôturer le mois"
            >
              <h2 className="font-display text-2xl text-ink">Clôturer {monthLabel(month)}</h2>
              <p className="mt-1.5 text-[0.88rem] leading-relaxed text-ink-soft">
                Le mois sera figé et rejoindra votre historique. Vous pourrez toujours le rouvrir si vous avez oublié une
                ligne.
              </p>

              <dl className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-surface-2 p-3">
                  <dt className="eyebrow">Épargné</dt>
                  <dd className="tabular mt-1 font-display text-xl text-amber">{euro(summary.totals.saving)}</dd>
                </div>
                <div className="rounded-xl bg-surface-2 p-3">
                  <dt className="eyebrow">Fin de mois</dt>
                  <dd
                    className={clsx(
                      'tabular mt-1 font-display text-xl',
                      summary.endOfMonth >= 0 ? 'text-mint-deep' : 'text-berry',
                    )}
                  >
                    {euroSigned(summary.endOfMonth)}
                  </dd>
                </div>
              </dl>

              {/*
                Écart aux prévisions. La note est facultative : on n'empêche
                personne de clôturer parce qu'il n'a pas envie de se justifier.
                Mais posée maintenant, elle vaut mieux que reconstituée dans six
                mois — c'est ce qui rendra l'histogramme de l'année lisible.
              */}
              {/*
                Clôturer sans avoir pointé, c'est figer un mois dont le
                disponible est faux. On ne l'interdit pas — le bouton reste
                actif — mais on le dit, une fois, au seul moment où c'est
                encore réparable.
              */}
              {aPointer.length > 0 && (
                <div className="mt-5 rounded-xl border border-amber/30 bg-amber-soft p-3.5">
                  <p className="flex items-center gap-2 text-[0.82rem] font-semibold text-ink">
                    <Icon name="AlertCircle" size={15} className="text-amber-deep" />
                    {aPointer.length} ligne{aPointer.length > 1 ? 's' : ''} sans pointage
                  </p>
                  <p className="mt-1 text-[0.78rem] leading-snug text-ink-soft">
                    {aPointer
                      .slice(0, 3)
                      .map((line) => line.label ?? CATEGORY_BY_ID[line.categoryId]?.label ?? '')
                      .join(', ')}
                    {aPointer.length > 3 ? `, et ${aPointer.length - 3} autre${aPointer.length - 3 > 1 ? 's' : ''}` : ''}
                    . Tant qu’elles ne sont pas marquées « Payé », elles ne sont pas retirées de votre
                    disponible à ce jour.
                  </p>
                  <div className="mt-2.5">
                    <Button
                      size="sm"
                      variant="outline"
                      icon="Check"
                      onClick={() => {
                        for (const line of aPointer) setLineDetails(month, lineKey(line), { paid: true })
                      }}
                    >
                      Tout marquer comme payé
                    </Button>
                  </div>
                </div>
              )}

              {ecarts.length > 0 && (
                <div className="mt-5 rounded-xl border border-amber/30 bg-amber-soft p-3.5">
                  <p className="flex items-center gap-2 text-[0.82rem] font-semibold text-ink">
                    <Icon name="AlertCircle" size={15} className="text-amber-deep" />
                    Le mois s’écarte de vos prévisions
                  </p>
                  <ul className="mt-2 flex flex-col gap-1">
                    {ecarts.slice(0, 3).map((e) => (
                      <li key={e.flow} className="tabular flex items-center justify-between text-[0.78rem]">
                        <span className="text-ink-soft">{FLOW_META[e.flow].short}</span>
                        <span className={favorable(e.flow, e.ecart) ? 'text-mint-deep' : 'text-berry-deep'}>
                          {euro(e.prevu)} prévu → {euro(e.reel)} ({euroSigned(e.ecart)})
                        </span>
                      </li>
                    ))}
                  </ul>
                  <label className="mt-3 block">
                    <span className="text-[0.76rem] text-ink-soft">Une raison ? (facultatif)</span>
                    <input
                      value={noteEcart}
                      onChange={(event) => setNoteEcart(event.target.value)}
                      placeholder="Le loyer a augmenté en juin"
                      className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-[0.85rem] text-ink outline-none focus:border-brand"
                    />
                  </label>
                </div>
              )}

              <p className="mt-5 text-[0.85rem] font-semibold text-ink">Comment avez-vous vécu ce mois ?</p>
              <div className="mt-2.5 grid grid-cols-5 gap-2">
                {MOODS.map((mood) => (
                  <button
                    key={mood.value}
                    type="button"
                    onClick={(event) => {
                      burst(event.currentTarget, ['mint', 'amber', 'orchid'], 18)
                      handleClose(mood.value)
                    }}
                    className="flex flex-col items-center gap-1.5 rounded-xl border border-line bg-surface p-2.5 transition hover:border-brand hover:bg-brand-soft"
                  >
                    <Icon name={mood.icon} size={18} className="text-ink-soft" />
                    <span className="text-center text-[0.65rem] leading-tight text-ink-muted">{mood.label}</span>
                  </button>
                ))}
              </div>

              <Button variant="ghost" full className="mt-4" onClick={() => setClosing(false)}>
                Annuler
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * Sous-total, posé entre deux postes de la liste.
 *
 * Une colonne de postes ne dit pas ce qu'il reste : il faut faire la
 * soustraction de tête. Deux repères la font à la place — ce qui reste une
 * fois l'obligatoire couvert, et ce qui reste une fois tout passé.
 *
 * Il est volontairement plus visible qu'une ligne de poste : c'est un
 * résultat, pas une saisie.
 */
function SousTotal({
  label,
  detail,
  valeur,
  tone,
}: {
  label: string
  detail: string
  valeur: number
  tone: 'brand' | 'mint' | 'berry'
}) {
  // Un reste négatif se dit en rouge, quel que soit le ton demandé : c'est la
  // seule information qui doit traverser la mise en page.
  const teinte = valeur < 0 ? TONE.berry : TONE[tone]
  return (
    <div className={clsx('flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5', teinte.bg, teinte.border)}>
      <span className={clsx('grid size-9 shrink-0 place-items-center rounded-xl bg-surface', teinte.deep)}>
        <Icon name={valeur < 0 ? 'AlertCircle' : 'Scale'} size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[1rem] leading-tight text-ink">{label}</span>
        <span className="block text-[0.72rem] leading-snug text-ink-muted">{detail}</span>
      </span>
      <span className={clsx('tabular shrink-0 font-display text-[1.35rem] leading-none', teinte.deep)}>
        {euroSigned(valeur)}
      </span>
    </div>
  )
}
