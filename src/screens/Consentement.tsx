import { useState } from 'react'
import { motion } from 'framer-motion'
import clsx from 'clsx'
import { useApp } from '../store/useApp'
import { Button } from '../components/ui/primitives'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { CGU, CONFIDENTIALITE, type Document } from '../domain/legal'

/**
 * Conditions et confidentialité, avant la première question personnelle.
 *
 * L'écran s'intercale entre la création du compte et le questionnaire
 * d'arrivée, qui demande l'âge, la vie de couple et les enfants. Demander
 * ces réponses d'abord et faire accepter les conditions ensuite serait
 * l'ordre inverse de celui que le RGPD impose, et de celui que le bon sens
 * suggère : on dit ce qu'on va faire des réponses avant de les demander.
 *
 * Les deux cases sont décochées au départ et doivent être cochées à la
 * main. Une case pré-cochée n'est pas un consentement, c'est une case
 * pré-cochée. La troisième, les statistiques, est facultative et le reste.
 */
export function Consentement() {
  const accepterConditions = useApp((s) => s.accepterConditions)
  const cancelSignUp = useApp((s) => s.cancelSignUp)
  const [cgu, setCgu] = useState(false)
  const [confidentialite, setConfidentialite] = useState(false)
  const [statistiques, setStatistiques] = useState(false)
  const [lecture, setLecture] = useState<Document | null>(null)

  const pret = cgu && confidentialite

  if (lecture) return <Lecture document={lecture} onClose={() => setLecture(null)} />

  return (
    <div className="pad-safe-top pad-safe-bottom pad-safe-x min-h-dvh bg-surface-2 [--pad-bottom:1.5rem] [--pad-top:1.5rem] [--pad-x:1rem]">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6"
        >
          <Logo size="sm" />
          <h1 className="mt-5 font-display text-2xl leading-tight text-ink">Avant de commencer</h1>
          <p className="mt-2 text-[0.88rem] leading-relaxed text-ink-soft">
            Les prochaines questions portent sur votre situation : votre foyer, vos revenus, vos
            charges. Voici ce qui en est fait, avant que vous n’y répondiez.
          </p>

          <ul className="mt-4 flex flex-col gap-2">
            <Fait icon="Smartphone">Tout reste sur cet appareil : aucun serveur ne reçoit vos saisies.</Fait>
            <Fait icon="Shield">Aucun identifiant bancaire n’est demandé, jamais.</Fait>
            <Fait icon="X">Aucune publicité, aucun profilage, aucune revente.</Fait>
            <Fait icon="ArrowDownFromLine">Vos données s’exportent et s’effacent en un bouton.</Fait>
          </ul>

          <div className="mt-5 flex flex-col gap-2">
            <Case
              coche={cgu}
              onChange={setCgu}
              onLire={() => setLecture(CGU)}
              texte="J’accepte les conditions générales d’utilisation"
            />
            <Case
              coche={confidentialite}
              onChange={setConfidentialite}
              onLire={() => setLecture(CONFIDENTIALITE)}
              texte="J’ai lu la politique de confidentialité"
            />
            <Case
              coche={statistiques}
              onChange={setStatistiques}
              texte="Statistiques d’usage anonymes (facultatif)"
              detail="Aucune n’est active aujourd’hui. Vous pourrez changer d’avis à tout moment."
            />
          </div>

          <Button
            full
            className="mt-5"
            disabled={!pret}
            icon="ArrowRight"
            onClick={() => accepterConditions({ statistiques })}
          >
            Continuer
          </Button>
          <button
            type="button"
            onClick={cancelSignUp}
            className="zone-appui mx-auto mt-3 block text-[0.82rem] font-semibold text-ink-muted hover:text-ink"
          >
            Revenir en arrière
          </button>
        </motion.div>
      </div>
    </div>
  )
}

function Fait({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5 text-[0.84rem] leading-snug text-ink-soft">
      <Icon name={icon} size={15} className="mt-0.5 shrink-0 text-brand" />
      <span>{children}</span>
    </li>
  )
}

/** Case à cocher de 44 px de haut, avec son lien de lecture. */
function Case({
  coche,
  onChange,
  onLire,
  texte,
  detail,
}: {
  coche: boolean
  onChange: (valeur: boolean) => void
  onLire?: () => void
  texte: string
  detail?: string
}) {
  return (
    <div
      className={clsx(
        'rounded-2xl border px-3 py-2.5 transition',
        coche ? 'border-brand bg-brand-soft' : 'border-line bg-surface',
      )}
    >
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={coche}
          onChange={(event) => onChange(event.target.checked)}
          className="size-5 shrink-0 accent-[var(--c-brand)]"
        />
        <span className="text-[0.86rem] leading-snug text-ink">{texte}</span>
      </label>
      {detail && <p className="mt-0.5 pl-8 text-[0.76rem] leading-snug text-ink-muted">{detail}</p>}
      {onLire && (
        <button
          type="button"
          onClick={onLire}
          className="zone-appui mt-0.5 ml-8 block text-[0.78rem] font-semibold text-brand-deep underline"
        >
          Lire le texte
        </button>
      )}
    </div>
  )
}

/** Le texte intégral, lisible sans connexion et sans quitter l'écran. */
export function Lecture({ document, onClose }: { document: Document; onClose: () => void }) {
  return (
    <div className="pad-safe-top pad-safe-bottom pad-safe-x min-h-dvh bg-surface-2 [--pad-bottom:1.5rem] [--pad-top:1rem] [--pad-x:1rem]">
      <div className="mx-auto w-full max-w-2xl">
        <button
          type="button"
          onClick={onClose}
          className="zone-appui flex items-center gap-1.5 py-2 text-[0.86rem] font-semibold text-brand-deep"
        >
          <Icon name="ArrowLeft" size={16} />
          Retour
        </button>
        <article className="card mt-2 p-5">
          <h1 className="font-display text-xl leading-tight text-ink">{document.titre}</h1>
          <p className="mt-1 text-[0.84rem] text-ink-muted">{document.resume}</p>
          {document.sections.map((section) => (
            <section key={section.titre} className="mt-5">
              <h2 className="font-display text-[1rem] leading-tight text-ink">{section.titre}</h2>
              {section.corps.map((paragraphe) => (
                <p key={paragraphe} className="mt-1.5 text-[0.85rem] leading-relaxed text-ink-soft">
                  {paragraphe}
                </p>
              ))}
            </section>
          ))}
        </article>
      </div>
    </div>
  )
}
