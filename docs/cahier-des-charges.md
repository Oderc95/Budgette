# Cahier des charges — Budgette

Transcription structurée du PDF « BUDGETTE – Appli de gestion budgétaire », remis le
9 décembre 2026, et de la planche de catégories fournie avec lui. Ce fichier est la
référence : en cas de désaccord entre le code et ce document, c'est le document qui dit
ce qui est attendu.

> **Budgette — Semez aujourd'hui. Récoltez demain.**

---

## I. Le projet

Application mobile de gestion du budget **personnel et familial**. Elle doit aider à
comprendre où va l'argent, anticiper les dépenses, et avancer dans ses projets.

Le problème traité : les informations sont dispersées entre comptes bancaires, factures,
notes et tableaux. Les revenus variables, les échéances et les dépenses ponctuelles
brouillent la visibilité sur le mois. Budgette réunit tout cela dans un même espace.

Public : des personnes à revenus réguliers **ou variables**, qui suivent leur budget
quotidiennement ou ponctuellement.

**Distinction centrale, à ne jamais confondre dans l'interface :**

| Notion | Définition |
| --- | --- |
| Les dépenses | ce qui est sorti |
| Les sommes mises de côté | ce qui est réservé, mais toujours là |
| Le **disponible à ce jour** | d'après les opérations réellement enregistrées |
| Le **reste estimé en fin de mois** | d'après les prévisions restantes |

Les deux derniers chiffres sont **distincts et affichés tous les deux**.

### Identité

- Palette **neutre et rose** — un rose discret, pas saturé.
- Typographie lisible, composants cohérents.
- La dimension ludique prend la forme d'une **progression visible et d'encouragements**,
  destinés à soutenir l'habitude **sans culpabiliser**. Elle reste discrète.

### Quatre espaces, plus le profil

| Espace | Rôle |
| --- | --- |
| **Accueil** | synthèse du budget, informations utiles pour orienter la prochaine action |
| **Mon mois** | préparation du budget, comparaison prévu / réel, enveloppes, charges, échéances |
| **Projets** | réserve de sécurité et objectifs d'épargne ; ajouter une somme, enregistrer une utilisation |
| **Mon année** | évolution du budget, cumuls, statut des mois |
| **Profil** | informations du compte et personnalisation |

---

## II. La persona — Camille, 38 ans

Un budget familial à piloter. En couple, deux enfants de 8 et 12 ans. Revenus salariés
**complétés par des missions ponctuelles**, donc parfois variables. Suivi hebdomadaire
sur mobile.

| | |
| --- | --- |
| **Objectifs** | anticiper les charges et les échéances · garder des enveloppes réalistes · constituer une réserve de sécurité · financer les projets familiaux |
| **Difficultés** | informations dispersées · dépenses irrégulières à anticiper · peu de temps pour la saisie · interfaces trop chargées |
| **Habitudes** | un point budget le dimanche · des consultations rapides sur mobile · un suivi renforcé avant les échéances |
| **Interface idéale** | budget prévu et réel faciles à comparer · reste disponible clairement expliqué · ajout d'une échéance rapide · épargne et projets visibles · rose discret et textes lisibles |

> « Je veux savoir ce qu'il me reste, anticiper les dépenses et avancer dans mes projets. »

---

## III. Parcours utilisateur

1. **Première ouverture et personnalisation** — questionnaire court **en six étapes**.
2. **Préparation du premier mois** — l'utilisateur complète son budget prévu : revenus
   attendus, charges, échéances, remboursements de dettes, enveloppes de dépenses,
   provisions et épargne. Il vérifie les montants et peut ajuster la répartition avant
   de commencer son suivi.
3. **Découverte de l'accueil** — synthèse, puis accès à Mon mois, Projets, Mon année.
4. **Suivi au quotidien** — dans Mon mois, renseigner les montants réellement reçus,
   dépensés ou mis de côté ; consulter les enveloppes ; ajouter une échéance ;
   enregistrer son paiement.
5. **Suivi de l'épargne et des projets** — créer un objectif, définir le montant à
   atteindre, suivre sa progression, ajouter une somme ou enregistrer une utilisation.
6. **Bilan et clôture du mois** — vérifier, compléter ce qui manque, examiner les écarts
   prévu / réel, puis clôturer. Le mois passe au statut **« Clôturé »** avec une coche
   verte ; le mois suivi reste **« En cours »**.
7. **Consultation de l'année** — bilans mensuels, cumuls, évolution.

Le parcours doit rester adapté à trois rythmes : **quotidien**, **hebdomadaire**
(le dimanche, comme Camille), **ponctuel** (autour des échéances).

---

## IV. Fonctionnalités par écran

### A. Profil

Accessible depuis l'icône de profil **en haut** de l'application. Présente les
informations déjà renseignées : prénom, adresse électronique, **avatar facultatif**.

Si le questionnaire n'a pas été rempli, une action **« Compléter mon profil »** invite à
le faire. Les réponses configurent progressivement l'expérience selon :

- **Situation personnelle et familiale** — âge ou tranche d'âge, budget individuel ou familial.
- **Organisation financière** — types de revenus, charges récurrentes, catégories de
  dépenses à suivre, et le **modèle de partage des charges communes du foyer** :
  **50/50**, **au prorata des revenus**, ou **montant fixe de chaque participation**.
- **Habitudes de suivi** — consultation quotidienne, point hebdomadaire, usage ponctuel.
- **Besoins et objectifs** — anticiper les échéances, organiser les dépenses, suivre des
  projets d'épargne.
- **Estimation de l'impôt sur le revenu**, si l'utilisateur est en France.

Une fois configuré, la page présente une synthèse, actualisable par **« Modifier mon
profil »**, plus l'accès aux paramètres du compte et à la déconnexion.

Blocs attendus à l'écran : *Configuration terminée* · *Ma situation* ·
*Mon organisation financière* · *Mon rythme de suivi* · *Mes objectifs* ·
*Estimation de l'impôt sur le revenu* (interrupteur) · *Mon compte*.

### B. Accueil

Point d'entrée après la configuration. Synthèse du mois en cours, **tel un tableau de
bord**. Met en évidence le reste disponible, les échéances à venir et la progression des
projets. Accès directs vers le suivi mensuel et les objectifs d'épargne.

**Doit rester simple et lisible** : aider à repérer ses priorités et choisir sa prochaine
action, sans avoir à consulter tout le détail.

Éléments relevés sur la maquette :

- *Disponible à ce jour* (chiffre principal) et *Reste estimé en fin de mois*.
- Bouton **Ajouter une opération**, lien **Voir mon mois**.
- Quatre à cinq indicateurs : Revenus reçus · Charges payées · Dépenses des enveloppes ·
  Dettes payées · Sommes mises de côté (avec le détail épargne / provisions).
- **Mes prochaines échéances** : date, libellé, montant, état *À payer*, et
  **+ Ajouter une échéance**.
- **Mes projets d'épargne** : barre de progression, montant / objectif, pourcentage.
- Rappel du prochain point budget (« Dimanche 18 octobre à 18 h »).
- Sélecteur de mois et badge d'état *En cours*.

### C. Mon mois

Espace principal de préparation et de suivi. Rassemble **revenus, charges, enveloppes de
dépenses, remboursements de dettes, provisions et épargne** du mois sélectionné.

**Deux vues, par bascule :**

- **Budget prévu** — organiser les revenus attendus et répartir les montants entre les
  différents besoins, avant leur réalisation.
  En-tête : *Revenus prévus* · *Budget réparti* · *Reste à répartir*.
  Actions : **Ajouter une échéance**, **Ajuster mon budget**.
- **Budget réel** — suivre les revenus reçus, les dépenses payées, les sommes
  effectivement mises de côté.
  En-tête : *Revenus reçus* · *Disponible à ce jour* · *Reste estimé en fin de mois*.
  Actions : **Ajouter une opération**, **Ajouter une échéance**.
  Pied : *Dépenses payées* et *Sommes mises de côté*.

**Les six postes**, identiques dans les deux vues, chacun ouvrant son détail :

| Poste | Exemple de sous-titre |
| --- | --- |
| Revenus | Salaire · Revenus complémentaires |
| Charges et échéances | Logement · Énergie · Assurances |
| Enveloppes de dépenses | Alimentation · Transport · Loisirs |
| Remboursements de dettes | Mensualités prévues |
| Provisions | Dépenses à venir |
| Épargne | Réserve de sécurité · Projets |

En vue réelle, chaque poste affiche en sous-titre son prévu et son restant :
« Prévu : 1 500 € · À payer : 430 € ».

Un **tableau Prévu / Réel / Reste** facilite la comparaison **par catégorie**. Un
**graphique** présente la répartition des revenus entre dépenses, sommes mises de côté et
disponible.

À la fin du mois : vérifier, examiner les écarts, clôturer.

### D. Projets

Donne une destination à l'épargne. Rassemble la **réserve de sécurité** (marquée
*Prioritaire*) et les projets créés.

Chaque projet présente : objectif financier, somme déjà constituée, **reste à réunir**,
pourcentage, et une **date cible facultative** (« Sans date cible » sinon).

Trois actions : **Créer un projet**, **Ajouter une somme**, **Enregistrer une
utilisation**. Le détail d'un projet retrace les **ajouts** et les **utilisations**.

En-tête : *Total constitué*, « Sommes affectées à vos réserves et projets ».
Pied : « Chaque versement fait avancer vos projets. »

> L'onglet doit rendre la progression visible **sans confondre les sommes épargnées avec
> les dépenses courantes**.

### E. Mon année

Vue d'ensemble sur l'année sélectionnée : bilans mensuels, cumuls, évolution des
principaux montants (revenus, dépenses, épargne).

**Répartition des revenus cumulés** en anneau, avec la légende chiffrée :
Charges et dépenses · Dettes remboursées · Épargne versée · Provisions versées ·
Reste disponible. Mention « Octobre en cours inclus » et la note : *répartition des
revenus cumulés, hors reports et financements ; le reste non affecté ne représente pas un
solde bancaire*.

**Mes bilans mensuels** : douze tuiles, chacune avec un **statut explicite** —
**Clôturé** (coche verte) · **En cours** · **À préparer**. La sélection d'un mois donne
accès à son détail.

Les indicateurs annuels doivent **distinguer les résultats des mois clôturés** des
montants encore susceptibles d'évoluer pendant le mois en cours.

---

## V. Le questionnaire en six étapes

Barre de progression « n / 6 ». Chaque écran porte la mention « Vos choix restent
modifiables » et un bouton Retour à partir du deuxième.

| # | Titre | Contenu |
| --- | --- | --- |
| 1 | **Votre situation** — « Un espace qui vous ressemble » | Tranche d'âge (facultatif) · Mon budget personnel / Le budget de mon foyer · J'ai des enfants à charge · Nombre d'enfants (facultatif) |
| 2 | **Vos revenus** — « Vos entrées d'argent » | Cases : Salaire · Activité indépendante · Aides et allocations · Pension ou retraite · Revenus locatifs · Autres revenus. Puis : vos revenus sont-ils réguliers ? *Plutôt stables* / *Variables selon les mois* / *Une partie stable, une partie variable* |
| 3 | **Vos charges** — « Les charges à prévoir » | Cases : Logement · Eau et énergie · Téléphone et internet · Assurances · Crédits et dettes · Abonnements · Impôts et taxes · Autres charges. « Vous ajouterez les montants et les dates ensuite. » |
| 4 | **Vos dépenses** — « Vos dépenses du quotidien » | *Au quotidien* : Courses · Transports · Santé · Vêtements · Loisirs · Vacances. *Pour vos enfants* : École et cantine · Activités des enfants · Garde d'enfants |
| 5 | **Votre rythme** — « Un budget à votre rythme » | Tous les jours · Chaque semaine · Chaque mois · Ponctuellement · **Mon moment préféré** (facultatif, ex. « Dimanche soir ») |
| 6 | **Vos préférences** — « Votre accueil, à votre façon » | **Votre priorité** (liste) · **Quelle présentation préférez-vous ?** *Essentiel* (les informations principales) / *Anticipation* (les dépenses à venir plus en évidence) / *Détail* (mes catégories et leur suivi) · **Afficher de petits défis** (interrupteur) · bouton **Créer mon interface** |

---

## VI. Catégories

La planche fournie définit **dix-huit familles**. Elles remplacent la liste plate
actuelle : une famille, puis ses postes.

| Famille | Postes |
| --- | --- |
| **Logement** | Loyer ou prêt immobilier · Taxes foncières · Assurance habitation · Entretien / réparations · Charges de copropriété · Jardin, entretien extérieur · Sécurité du domicile · Déneigement |
| **Services essentiels** | Électricité · Gaz naturel ou propane · Eau · Internet · Téléphone fixe · Téléphone mobile · Câble ou satellite · Collecte des déchets |
| **Alimentation** | Épicerie · Restaurants · Plats à emporter · Déjeuners au travail ou à l'école · Café et collations |
| **Animaux** | Nourriture et friandises · Soins vétérinaires · Toilettage · Jouets · Licence et permis · Assurance animaux |
| **Courses ménagères** | Produits d'entretien · Hygiène et soins · Papier et mouchoirs · Lessive · Petits électroménagers · Ampoules et piles · Sacs poubelle |
| **Vêtements** | Vêtements adultes · Vêtements enfants · Chaussures · Accessoires · Nettoyage à sec · Retouches |
| **Santé** | Assurance santé · Consultations · Médicaments · Lunettes et lentilles · Soins dentaires · Suppléments |
| **Assurances** | Assurance auto · Assurance habitation · Assurance vie · Assurance invalidité · Assurance responsabilité |
| **Voyages** | Transport · Hébergement · Nourriture · Activités · Souvenirs · Assurance voyage |
| **Loisirs et divertissements** | Sorties au cinéma · Abonnements · Streaming · Jeux vidéo · Livres · Concerts et spectacles · Loisirs créatifs · Sports et activités |
| **Cadeaux et dons** | Anniversaires · Fêtes · Noël · Mariages · Dons caritatifs · Pourboires |
| **Éducation** | Frais de scolarité · Garde d'enfants · Fournitures scolaires · Livres · Activités périscolaires · Cours particuliers |
| **Enfants** | Garde d'enfants · Vêtements · Couches et soins · Jouets · Activités · Épargne études |
| **Transport** | Paiement de voiture · Essence · Assurance auto · Entretien et réparations · Péages et stationnement · Transports en commun · Location de voiture |
| **Dette** | Cartes de crédit · Prêts étudiants · Prêts personnels · Prêt auto · Hypothèque · Autres dettes |
| **Épargne** | Fonds d'urgence · Épargne retraite · Épargne pour enfants · Vacances · Investissements |
| **Dépenses diverses** | Meubles et déco · Électroménagers · Réparations maison · Soins personnels · Coiffure · Divers imprévus |
| **Prévoyance** | Testament · Frais funéraires · Planification successorale · Conseils financiers · Santé mentale · Développement personnel |

### Points à trancher sur les catégories

Trois postes apparaissent dans deux familles à la fois — ce n'est pas une erreur de
lecture, la planche les répète :

- **Assurance habitation** : Logement *et* Assurances.
- **Assurance auto** : Transport *et* Assurances.
- **Garde d'enfants** : Éducation *et* Enfants.

Deux postes ne concernent pas la France métropolitaine : **Déneigement**, et le vocabulaire
« Licence et permis » pour les animaux. La planche semble d'origine canadienne.

Enfin, les familles **Dette** et **Épargne** ne sont pas des catégories de dépense : elles
correspondent à deux des six postes de « Mon mois ». Elles ne doivent pas se retrouver au
même niveau que « Alimentation » dans un sélecteur de catégorie.
