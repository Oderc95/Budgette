import { useState } from 'react'
import { useCascade } from '../lib/useCascade'
import clsx from 'clsx'
import { useApp } from '../store/useApp'
import { CHALLENGES, estReussie, mesurer } from '../domain/challenges'
import { CADENCE_META, GROWTH_STAGES, levelFromXp, seasonForMonth, stageForLevel } from '../domain/gamification'
import { STRATEGY_BY_ID } from '../domain/strategy'
import { ChallengeCard } from './ChallengeCard'
import { Card, CardHeader, Progress } from './ui/primitives'
import { Mascot } from './Mascot'
import { Icon } from './Icon'
import { monthKey } from '../lib/format'
import type { ChallengeCadence } from '../domain/types'

const CADENCES: ChallengeCadence[] = ['unique', 'monthly', 'yearly']

/**
 * Les quêtes, telles qu'elles s'affichent dans le profil.
 *
 * Elles avaient leur écran et leur onglet. Le cahier des charges n'en
 * prévoit ni l'un ni l'autre : la progression y tient en encouragements,
 * derrière un interrupteur. Elles vivent donc là où l'on active les petits
 * défis, et la barre du bas garde ses cinq destinations.
 */
export function Quetes() {
  const profile = useApp((s) => s.profile)
  const budgets = useApp((s) => s.budgets)
  const pockets = useApp((s) => s.pockets)
  const goals = useApp((s) => s.goals)
  const month = useApp((s) => s.activeMonth)
  const ctx = { budgets, month, pockets, goals }
  const [cadence, setCadence] = useState<ChallengeCadence>('monthly')
  const [volet, setVolet] = useState<'restantes' | 'gagnees'>('restantes')
  // Les cartes de défis tombent en cascade à chaque changement de liste.
  const listeRef = useCascade<HTMLDivElement>('.group', [cadence, volet])

  const season = seasonForMonth(monthKey(new Date()))
  const level = levelFromXp(profile.xp)
  const stage = stageForLevel(level.level)
  const stageIndex = GROWTH_STAGES.findIndex((g) => g.id === stage.id)
  const strategy = STRATEGY_BY_ID[profile.strategyId]
  const featured = new Set(strategy?.featuredChallenges ?? [])

  /*
   * Ordre d'affichage : ce qui reste à faire d'abord, en commençant par les
   * quêtes que la stratégie met en avant. Les quêtes déjà gagnées descendent :
   * elles ne demandent plus rien.
   */
  /*
   * Les quêtes du rythme choisi, partagées en deux : ce qui reste, ce qui est
   * gagné. Celles que la stratégie met en avant passent devant, puis les
   * moins chères en expérience — on commence par ce qui est à portée.
   */
  const duRythme = CHALLENGES.filter((c) => c.cadence === cadence).sort((a, b) => {
    const aMisEnAvant = featured.has(a.id) ? 0 : 1
    const bMisEnAvant = featured.has(b.id) ? 0 : 1
    return aMisEnAvant - bMisEnAvant || a.xp - b.xp
  })
  const gagnees = duRythme.filter((c) => estReussie(c, mesurer(c, ctx), ctx))
  const restantes = duRythme.filter((c) => !estReussie(c, mesurer(c, ctx), ctx))
  /*
   * Sans quête gagnée il n'y a pas de bascule, donc rien à afficher d'autre
   * que ce qui reste — même si le volet mémorisé dit le contraire.
   */
  const affichees = gagnees.length > 0 && volet === 'gagnees' ? gagnees : restantes

  // Le compteur relit la mesure : il ne peut pas afficher « 3/5 » alors que
  // les cartes en dessous en montrent deux de gagnées.
  const completedCount = (target: ChallengeCadence) =>
    CHALLENGES.filter((c) => c.cadence === target).filter((c) => estReussie(c, mesurer(c, ctx), ctx)).length

  return (
    <section className="flex flex-col gap-4">
      {/* Un titre de section, pas une carte : les quêtes sont déjà une
          succession de cartes, et une carte dans une carte alourdit tout. */}
      <header>
        <p className="eyebrow">Vos quêtes</p>
        <h2 className="mt-1 font-display text-[1.35rem] leading-tight text-ink">
          Ce que votre saisie débloque
        </h2>
        <p className="mt-1 text-[0.85rem] leading-relaxed text-ink-soft">
          Chaque quête se mesure sur les chiffres du mois. Rien à cocher : saisissez, elles se
          valident.
        </p>
      </header>

      {/*
        La carte de progression. Elle empilait saison, niveau, série et
        multiplicateur sur une seule rangée de pastilles qui se chevauchaient
        au moindre écran étroit — « Saison 4 · Repos » collé à un blurb collé
        à trois puces. Elle est reconstruite en deux temps : la progression
        d'abord, puisque c'est ce qu'on vient voir ; la saison ensuite, comme
        un contexte.
      */}
      <Card>
        <div className="px-5 pb-4 pt-5">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">Votre progression</p>
              <p className="mt-1 font-display text-[1.6rem] leading-none text-ink">
                Niveau {level.level}
              </p>
              <p className="mt-1 text-[0.82rem] leading-snug text-ink-soft">{stage.label}</p>
            </div>
            <Mascot stageIndex={stageIndex} size={64} animate={false} />
          </div>

          <div className="mt-4">
            <Progress value={level.progress} tone="brand" height={8} label="Progression du niveau" />
            <p className="tabular mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[0.76rem] text-ink-muted">
              <span>
                {level.xpInLevel} / {level.xpForLevel} XP
              </span>
              <span>encore {level.xpForLevel - level.xpInLevel} XP avant le niveau {level.level + 1}</span>
            </p>
          </div>
        </div>

        {/* La saison, et ce qu'elle suggère. Sur sa propre ligne : c'est une
            phrase, pas une étiquette. */}
        <div className="flex items-start gap-3 border-t border-line px-5 py-3.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-deep">
            <Icon name={season.theme.icon} size={16} />
          </span>
          <p className="min-w-0 flex-1 text-[0.82rem] leading-snug text-ink-soft">
            <span className="font-semibold text-ink">{season.label}</span> — {season.theme.blurb}
          </p>
        </div>
      </Card>

      {/* Sélecteur de cadence */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {CADENCES.map((item) => {
          const active = cadence === item
          const total = CHALLENGES.filter((c) => c.cadence === item).length
          return (
            <button
              key={item}
              type="button"
              onClick={() => setCadence(item)}
              className={clsx(
                'flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[0.85rem] font-semibold transition',
                active ? 'border-brand bg-brand-soft text-brand-deep' : 'border-line bg-surface text-ink-soft hover:bg-surface-2',
              )}
            >
              <Icon name={CADENCE_META[item].icon} size={15} />
              {CADENCE_META[item].label}
              <span className={clsx('tabular rounded-full px-1.5 text-[0.72rem]', active ? 'bg-brand text-on-accent' : 'bg-surface-2')}>
                {completedCount(item)}/{total}
              </span>
            </button>
          )
        })}
      </div>

      <Card>
        <CardHeader
          title={CADENCE_META[cadence].plural}
          hint={CADENCE_META[cadence].resetHint}
          icon={CADENCE_META[cadence].icon}
          tone="amber"
        />

        {/*
          Deux listes, pas une. Mêlées, les quêtes gagnées noyaient celles qui
          restent : on cherchait ce qu'il y avait à faire au milieu de ce qui
          était déjà fait. La bascule n'apparaît qu'une fois la première
          gagnée — proposer un onglet vide reviendrait à promettre quelque
          chose qui n'existe pas encore.
        */}
        {gagnees.length > 0 && (
          <div className="flex gap-1.5 px-5 pb-1">
            {([
              { id: 'restantes' as const, label: 'À faire', n: restantes.length },
              { id: 'gagnees' as const, label: 'Validées', n: gagnees.length },
            ]).map((onglet) => (
              <button
                key={onglet.id}
                type="button"
                onClick={() => setVolet(onglet.id)}
                aria-pressed={volet === onglet.id}
                className={clsx(
                  'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.82rem] font-semibold transition',
                  volet === onglet.id
                    ? 'bg-brand text-on-accent'
                    : 'text-ink-soft hover:bg-surface-2 hover:text-ink',
                )}
              >
                {onglet.label}
                <span
                  className={clsx(
                    'tabular rounded-full px-1.5 text-[0.72rem]',
                    volet === onglet.id ? 'bg-[rgb(255_255_255/0.22)]' : 'bg-surface-2',
                  )}
                >
                  {onglet.n}
                </span>
              </button>
            ))}
          </div>
        )}

        <div ref={listeRef} className="grid gap-3 px-5 pb-5 pt-3 lg:grid-cols-2">
          {affichees.length === 0 ? (
            <p className="text-[0.86rem] leading-snug text-ink-muted lg:col-span-2">
              {volet === 'restantes'
                ? 'Tout est validé pour ce rythme. Il n’y a plus rien à aller chercher.'
                : 'Aucune quête validée pour l’instant.'}
            </p>
          ) : (
            affichees.map((challenge) => (
              <ChallengeCard key={challenge.id} challenge={challenge} featured={featured.has(challenge.id)} />
            ))
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Comment ça compte" icon="Info" tone="indigo" />
        <ul className="flex flex-col gap-2.5 px-5 pb-5 text-[0.85rem] leading-relaxed text-ink-soft">
          <li className="flex gap-2">
            <Icon name="Check" size={15} className="mt-0.5 shrink-0 text-mint" />
            Rien ne se coche à la main : chaque quête se lit dans votre saisie du mois, et se valide toute seule.
          </li>
          <li className="flex gap-2">
            <Icon name="Check" size={15} className="mt-0.5 shrink-0 text-mint" />
            Corriger une saisie peut faire retomber une quête sous son seuil. L’expérience déjà gagnée, elle, reste acquise.
          </li>
          <li className="flex gap-2">
            <Icon name="Check" size={15} className="mt-0.5 shrink-0 text-mint" />
            Manquer une quête ne retire jamais d’expérience. On ne construit pas une habitude avec une punition.
          </li>
        </ul>
      </Card>
    </section>
  )
}
