/**
 * Conditions générales et politique de confidentialité.
 *
 * Le texte vit ici, et non dans une page web lointaine, pour deux raisons.
 * La première est pratique : Google Play et l'App Store exigent que ces
 * documents soient consultables, et une application qui fonctionne hors
 * ligne ne peut pas s'en remettre à un lien. La seconde est honnête : on
 * demande à quelqu'un d'accepter un texte, il faut qu'il puisse le lire
 * sans quitter l'écran où on le lui demande.
 *
 * `VERSION` change dès qu'une clause change. Le consentement enregistré
 * porte sa version : une mise à jour des conditions repose la question,
 * elle ne se glisse pas dans le dos de personne.
 */

export const VERSION = '2026-12-09'

export interface Document {
  id: 'cgu' | 'confidentialite'
  titre: string
  resume: string
  sections: { titre: string; corps: string[] }[]
}

export const CGU: Document = {
  id: 'cgu',
  titre: 'Conditions générales d’utilisation',
  resume: 'Ce que Budgette fait, ce qu’il ne fait pas, et ce que vous en attendez.',
  sections: [
    {
      titre: '1. Objet',
      corps: [
        'Budgette est un outil de suivi budgétaire personnel. Il vous aide à noter vos revenus, vos charges, vos enveloppes de dépenses et vos projets d’épargne, puis à les comparer d’un mois sur l’autre.',
        'L’utilisation de l’application est gratuite et ne nécessite aucun paiement.',
      ],
    },
    {
      titre: '2. Ce que Budgette n’est pas',
      corps: [
        'Budgette n’est ni une banque, ni un établissement de paiement, ni un intermédiaire en opérations de banque. Aucune somme n’y transite.',
        'Budgette ne fournit aucun conseil en investissement, aucune recommandation financière personnalisée et aucun conseil fiscal. L’estimation de l’impôt sur le revenu proposée dans l’application est indicative : elle ne remplace pas le simulateur officiel de l’administration fiscale, et ne saurait engager la responsabilité de l’éditeur.',
        'Budgette ne se connecte à aucun compte bancaire et ne demande jamais d’identifiants bancaires.',
      ],
    },
    {
      titre: '3. Vos saisies vous appartiennent',
      corps: [
        'Les montants, intitulés et notes que vous saisissez sont les vôtres. Vous pouvez les modifier, les exporter ou les effacer à tout moment depuis l’écran « Profil ».',
        'L’exactitude des chiffres affichés dépend de l’exactitude de ce que vous saisissez : l’application calcule, elle ne vérifie pas.',
      ],
    },
    {
      titre: '4. Disponibilité et limites',
      corps: [
        'L’application est fournie en l’état. L’éditeur s’efforce d’en assurer le bon fonctionnement mais ne garantit pas une disponibilité ininterrompue ni l’absence totale d’erreur.',
        'Tant qu’aucune synchronisation n’est activée, vos données sont conservées sur votre appareil uniquement. Désinstaller l’application ou effacer les données du navigateur les supprime définitivement, sans possibilité de récupération par l’éditeur.',
      ],
    },
    {
      titre: '5. Âge minimum',
      corps: [
        'L’application est destinée aux personnes âgées de 16 ans ou plus. Les âges d’enfants que vous pouvez saisir servent uniquement au calcul de vos parts fiscales : aucun compte n’est créé pour eux et aucune donnée ne leur est associée.',
      ],
    },
    {
      titre: '6. Évolution des conditions',
      corps: [
        'Toute modification de ces conditions vous sera présentée à l’ouverture de l’application, et votre accord vous sera redemandé. Refuser vous laisse l’accès à vos données et à leur export.',
      ],
    },
  ],
}

export const CONFIDENTIALITE: Document = {
  id: 'confidentialite',
  titre: 'Politique de confidentialité',
  resume: 'Quelles données, pourquoi, où elles vivent, et comment les reprendre.',
  sections: [
    {
      titre: '1. Qui traite vos données',
      corps: [
        'Dans la version actuelle, personne d’autre que vous. L’application fonctionne entièrement sur votre appareil : aucun serveur ne reçoit vos saisies, aucun compte distant n’est créé.',
      ],
    },
    {
      titre: '2. Ce qui est enregistré',
      corps: [
        'Identité déclarée : prénom ou pseudonyme, adresse électronique si vous la renseignez, photo de profil si vous en ajoutez une.',
        'Situation déclarée : tranche d’âge, vie de couple, nombre d’enfants et leur âge, pays. Ces réponses sont facultatives et servent au calcul des parts fiscales et au partage des charges du foyer.',
        'Données budgétaires : montants, intitulés, catégories, notes, projets d’épargne et opérations que vous saisissez.',
        'Réglages : thème, rythme de suivi, rappels.',
      ],
    },
    {
      titre: '3. Ce qui n’est jamais collecté',
      corps: [
        'Aucun identifiant bancaire, aucun numéro de carte, aucun relevé.',
        'Aucune position géographique, aucun carnet d’adresses, aucune donnée de santé.',
        'Aucun traceur publicitaire, aucun profilage, aucune revente à un tiers. L’application ne contient pas de régie publicitaire.',
      ],
    },
    {
      titre: '4. Où vivent vos données',
      corps: [
        'Dans le stockage local de l’application, sur votre appareil. La photo de profil y est réduite à 256 pixels avant d’être enregistrée.',
        'Elles n’en sortent que si vous les exportez vous-même.',
      ],
    },
    {
      titre: '5. Combien de temps',
      corps: [
        'Aussi longtemps que vous gardez l’application installée. La suppression du compte, disponible dans l’écran « Profil », efface immédiatement et définitivement l’intégralité des données de l’appareil.',
      ],
    },
    {
      titre: '6. Vos droits',
      corps: [
        'Accès et portabilité : le bouton « Exporter mes données » produit un fichier lisible contenant l’intégralité de vos saisies.',
        'Rectification : toutes vos saisies sont modifiables directement dans l’application.',
        'Effacement : le bouton « Supprimer mon compte » efface tout, sans délai et sans copie conservée.',
        'Ces droits s’exercent sans demande à adresser à quiconque, puisque vos données ne quittent pas votre appareil.',
      ],
    },
    {
      titre: '7. Statistiques d’usage',
      corps: [
        'Aucune mesure d’audience n’est active. Si elle le devenait, elle serait anonyme, facultative, et votre accord vous serait demandé séparément — refuser n’enlèverait aucune fonctionnalité.',
      ],
    },
    {
      titre: '8. Le jour où la synchronisation arrivera',
      corps: [
        'Une sauvegarde en ligne est prévue. Elle ne sera jamais activée sans votre accord explicite, demandé séparément de l’acceptation des présentes conditions, et refusable sans perdre l’accès à votre budget.',
        'Ce jour-là, cette politique sera mise à jour et votre consentement redemandé.',
      ],
    },
  ],
}

export const DOCUMENTS: Document[] = [CGU, CONFIDENTIALITE]
