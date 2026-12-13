import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import clsx from 'clsx'
import { useApp } from '../store/useApp'
import { Button, Card, Chip } from '../components/ui/primitives'
import { TONE } from '../components/ui/tone'
import { CountUp } from '../components/CountUp'
import { Icon } from '../components/Icon'
import { PremiersPas } from '../components/PremiersPas'
import { PanneauOperation } from '../components/AjouterOperation'
import { PanneauEcheance } from '../components/PlanifierEcheance'
import { useLecon } from '../lib/useLecon'
import { pocketBalance, summarize } from '../domain/budget'
import { CATEGORY_BY_ID } from '../domain/categories'
import { sectionsOuvertes } from '../domain/progression'
import { libellePoint, prochainPoint } from '../domain/rappel'
import { programmerRappel } from '../lib/native'
import { euro, monthKey, monthLabel } from '../lib/format'
import { useCascade } from '../lib/useCascade'

/**
 * Accueil — le tableau de bord du mois en cours.
 *
 * Le cahier des charges est explicite sur ce que cet écran doit rester :
 * « simple et lisible », son rôle est « d'aider l'utilisateur à repérer ses
 * priorités et à choisir sa prochaine action, sans devoir consulter tous les
 * détails de son budget ».
 *
 * Il ne porte donc que quatre choses : les deux chiffres qui comptent, les
 * cinq indicateurs du mois, ce qui tombe bientôt, et où en sont les projets.
 * Le score de santé, les graphiques de tendance et les défis vivent sur leurs
 * propres écrans — les remonter ici reviendrait à demander de tout lire pour
 * savoir quoi faire.
 */
export function Dashboard() {
  const profile = useApp((s) => s.profile)
  const budgets = useApp((s) => s.budgets)
  const pockets = useApp((s) => s.pockets)
  const planned = useApp((s) => s.planned)
  const goals = useApp((s) => s.goals)
  const petitsDefis = useApp((s) => s.petitsDefis)
  const activeMonth = useApp((s) => s.activeMonth)

  const live = monthKey(new Date())
  const month = budgets.some((b) => b.month === live) ? live : (budgets[budgets.length - 1]?.month ?? live)
  const budget = budgets.find((b) => b.month === month)
  const summary = summarize(budget, month)

  const anneeOuverte = sectionsOuvertes({
    budgets,
    goals,
    profile,
    activeMonth,
    petitsDefis,
    pockets,
  }).has('annee')

  const kpiRef = useCascade<HTMLDivElement>(':scope > *', [], { step: 60 })
  const [operation, setOperation] = useState(false)
  const [echeance, setEcheance] = useState(false)

  /*
   * L'échéance ne s'explique qu'une fois le mois entamé : avant, la notion
   * de « préremplir les mois à venir » ne renvoie à rien de vécu.
   */
  useLecon('echeance', summary.totals.charge > 0)

  /*
   * Le prochain point budget, tel que le rythme déclaré le place. Il est
   * annoncé à l'écran et programmé en notification : la phrase seule serait
   * un pense-bête qu'il faut penser à venir lire.
   */
  const point = prochainPoint(profile.setup)
  // L'instant, et non l'objet `Date` : deux rendus successifs produisent deux
  // objets différents pour la même date, et reprogrammeraient sans fin.
  const instantPoint = point?.getTime() ?? null
  const texteRappel = `C’est le moment de faire le point sur ${monthLabel(month)}.`
  useEffect(() => {
    void programmerRappel(instantPoint === null ? null : new Date(instantPoint), texteRappel)
  }, [instantPoint, texteRappel])

  const heure = new Date().getHours()
  const salutation = heure < 12 ? 'Bonjour' : heure < 18 ? 'Bel après-midi' : 'Bonsoir'

  /** Ce qui a réellement été payé dans un poste, par opposition au prévu. */
  const paye = (flow: string) =>
    (budget?.lines ?? [])
      .filter((l) => CATEGORY_BY_ID[l.categoryId]?.flow === flow && l.paid)
      .reduce((somme, l) => somme + l.amount, 0)

  const indicateurs = [
    { label: 'Revenus reçus', valeur: summary.totals.income, icon: 'TrendingUp', tone: 'mint' as const },
    { label: 'Charges payées', valeur: paye('charge'), icon: 'CalendarDays', tone: 'indigo' as const },
    { label: 'Dépenses des enveloppes', valeur: summary.totals.envelope, icon: 'Wallet', tone: 'orchid' as const },
    { label: 'Dettes payées', valeur: paye('debt'), icon: 'FileText', tone: 'berry' as const },
    {
      label: 'Sommes mises de côté',
      valeur: summary.totals.saving + summary.totals.provision,
      icon: 'PiggyBank',
      tone: 'amber' as const,
      aide: `Épargne ${euro(summary.totals.saving)} · Provisions ${euro(summary.totals.provision)}`,
    },
  ]

  /*
   * Prochaines échéances. Une échéance est dite réglée quand la ligne
   * correspondante du mois est pointée payée — c'est le même geste que dans
   * « Mon mois », pas un second registre à tenir.
   */
  const echeances = planned
    .filter((item) => item.recurrence === 'monthly' || item.month === month)
    .map((item) => ({
      ...item,
      regle: (budget?.lines ?? []).some(
        (l) => l.categoryId === item.categoryId && l.paid && (l.label ?? '') === item.label,
      ),
    }))
    .sort((a, b) => Number(a.regle) - Number(b.regle) || a.day - b.day)
    .slice(0, 4)

  const projets = [...pockets]
    .sort((a, b) => Number(Boolean(b.priority)) - Number(Boolean(a.priority)))
    .slice(0, 3)

  return (
    <div className="flex flex-col gap-5">
      <PanneauOperation ouvert={operation} month={month} onClose={() => setOperation(false)} />
      <PanneauEcheance ouvert={echeance} month={month} onClose={() => setEcheance(false)} />

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[2rem] leading-tight text-ink">
            {salutation} {profile.displayName}
          </h1>
          <p className="mt-0.5 text-[0.9rem] text-ink-soft">Votre mois en un coup d’œil</p>
        </div>
        <div className="flex items-center gap-2">
          <Chip tone="indigo" icon="CalendarDays">
            <span className="capitalize">{monthLabel(month)}</span>
          </Chip>
          <Chip tone={summary.closed ? 'mint' : 'amber'} icon={summary.closed ? 'Check' : 'PenLine'}>
            {summary.closed ? 'Clôturé' : 'En cours'}
          </Chip>
        </div>
      </header>

      <PremiersPas onOperation={summary.closed ? undefined : () => setOperation(true)} />

      {/*
        Les deux chiffres, et leur hiérarchie. Le disponible à ce jour est le
        plus gros parce que c'est la question qu'on se pose en ouvrant
        l'application ; le reste estimé le suit, plus discret, parce qu'il
        répond à une autre question.
      */}
      <Card className="overflow-hidden">
        <div className="bg-brand-soft px-5 py-4">
          <p className="text-[0.72rem] font-semibold uppercase tracking-wider text-brand-deep">
            Disponible à ce jour
          </p>
          <p className="tabular mt-0.5 font-display text-[2.6rem] leading-none text-brand-deep">
            <CountUp value={summary.available} format={euro} />
          </p>
          <p className="mt-1 text-[0.76rem] text-ink-muted">Selon les opérations enregistrées</p>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
          <div className="min-w-0">
            <p className="text-[0.72rem] font-semibold uppercase tracking-wider text-ink-muted">
              Reste estimé en fin de mois
            </p>
            <p
              className={clsx(
                'tabular mt-0.5 font-display text-xl leading-none',
                summary.endOfMonth >= 0 ? 'text-ink' : 'text-berry-deep',
              )}
            >
              {euro(summary.endOfMonth)}
            </p>
          </div>
          <p className="shrink-0 text-right text-[0.72rem] leading-tight text-ink-muted">
            Selon les
            <br />
            prévisions restantes
          </p>
        </div>
        {/*
          Côte à côte sur un écran étroit, les deux libellés passaient à la
          ligne et l'icône se retrouvait seule à gauche d'un texte centré :
          deux pavés de travers. Ils s'empilent tant que la largeur ne
          permet pas de les écrire sur une ligne.
        */}
        <div className="flex flex-col gap-2 border-t border-line px-5 py-3 sm:flex-row">
          <Button
            icon="Plus"
            className="sm:flex-1"
            full
            disabled={summary.closed}
            onClick={() => setOperation(true)}
          >
            Ajouter une opération
          </Button>
          <Link to="/mois" className="sm:flex-1">
            <Button variant="outline" icon="CalendarDays" full>
              Voir mon mois
            </Button>
          </Link>
        </div>
      </Card>

      {/* Les cinq indicateurs du mois */}
      <div ref={kpiRef} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
        {indicateurs.map((item) => (
          <div key={item.label} className={clsx('rounded-2xl border p-3', TONE[item.tone].bg, TONE[item.tone].border)}>
            <p className="flex items-center gap-1.5 text-[0.66rem] font-semibold uppercase leading-tight tracking-wider text-ink-muted">
              <Icon name={item.icon} size={12} />
              {item.label}
            </p>
            <p className={clsx('tabular mt-1 font-display text-[1.35rem] leading-none', TONE[item.tone].deep)}>
              {euro(item.valeur)}
            </p>
            {item.aide && <p className="mt-1 text-[0.62rem] leading-tight text-ink-muted">{item.aide}</p>}
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Prochaines échéances */}
        <Card>
          <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
            <h2 className="font-display text-[1.05rem] leading-tight text-ink">Mes prochaines échéances</h2>
            {/* « Tout voir » n'existe que si l'année est ouverte : sinon le lien
                renvoyait ici même, et on croyait avoir mal cliqué. */}
            {anneeOuverte && (
              <Link to="/annee" className="text-[0.78rem] font-semibold text-brand-deep hover:underline">
                Tout voir
              </Link>
            )}
          </div>
          {echeances.length === 0 ? (
            <p className="px-5 pb-4 text-[0.82rem] leading-snug text-ink-muted">
              Rien de planifié pour ce mois. Posez vos charges récurrentes au calendrier, elles
              prérempliront les mois suivants.
            </p>
          ) : (
            <ul className="flex flex-col px-3 pb-2">
              {echeances.map((item) => {
                const categorie = CATEGORY_BY_ID[item.categoryId]
                return (
                  <li key={item.id} className="flex items-center gap-3 rounded-xl px-2 py-2">
                    <span className="tabular w-12 shrink-0 text-[0.74rem] font-semibold text-ink-muted">
                      {item.day} {monthLabel(month).slice(0, 4)}
                    </span>
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-ink-soft">
                      <Icon name={categorie?.icon ?? 'CalendarDays'} size={15} />
                    </span>
                    <span className="min-w-0 flex-1 text-[0.86rem] font-medium leading-snug text-ink">{item.label}</span>
                    <span className="tabular shrink-0 text-[0.86rem] font-semibold text-ink">{euro(item.amount)}</span>
                    <span
                      className={clsx(
                        'chip shrink-0',
                        item.regle ? 'bg-mint-soft text-mint-deep' : 'bg-berry-soft text-berry-deep',
                      )}
                    >
                      {item.regle ? 'Payé' : 'À payer'}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="px-5 pb-4">
            <Button
              size="sm"
              variant="outline"
              icon="Plus"
              full
              onClick={() => setEcheance(true)}
              data-lecon="echeance"
            >
              Ajouter une échéance
            </Button>
          </div>
        </Card>

        {/* Projets d'épargne */}
        <Card>
          <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
            <h2 className="font-display text-[1.05rem] leading-tight text-ink">Mes projets d’épargne</h2>
            <Link to="/projets" className="text-[0.78rem] font-semibold text-brand-deep hover:underline">
              Voir mes projets
            </Link>
          </div>
          {projets.length === 0 ? (
            <p className="px-5 pb-4 text-[0.82rem] leading-snug text-ink-muted">
              Aucun projet pour l’instant. Une réserve de sécurité est le premier à ouvrir.
            </p>
          ) : (
            <ul className="flex flex-col gap-3 px-5 pb-5">
              {projets.map((projet) => {
                const solde = pocketBalance(projet, budgets)
                const part = projet.target ? Math.min(1, solde / projet.target) : 0
                const tone = TONE[projet.tone]
                return (
                  <li key={projet.id}>
                    <p className="flex items-center gap-2">
                      <span className={clsx('grid size-7 shrink-0 place-items-center rounded-lg', tone.bg, tone.deep)}>
                        <Icon name={projet.icon} size={13} />
                      </span>
                      <span className="min-w-0 flex-1 text-[0.86rem] font-medium leading-snug text-ink">
                        {projet.label}
                      </span>
                      <span className="tabular shrink-0 text-[0.78rem] text-ink-soft">
                        {euro(solde)}
                        {projet.target !== null && <span className="text-ink-muted"> / {euro(projet.target)}</span>}
                      </span>
                      {projet.target !== null && (
                        <span className="tabular w-10 shrink-0 text-right text-[0.76rem] font-semibold text-ink-muted">
                          {Math.round(part * 100)} %
                        </span>
                      )}
                    </p>
                    {projet.target !== null && (
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
                        <motion.span
                          className={clsx('block h-full rounded-full', tone.solid)}
                          initial={{ width: 0 }}
                          whileInView={{ width: `${part * 100}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Le rendez-vous du rythme choisi à l'arrivée. */}
      {point ? (
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center text-[0.82rem] text-ink-soft">
          <Icon name="Sprout" size={14} className="text-mint" />
          <span>Votre prochain point budget</span>
          <span className="font-semibold text-ink">{libellePoint(point)}</span>
        </p>
      ) : (
        <p className="flex items-center justify-center gap-2 text-[0.8rem] text-ink-muted">
          <Icon name="Sprout" size={14} className="text-mint" />
          Semez aujourd’hui. Récoltez demain.
        </p>
      )}
    </div>
  )
}
