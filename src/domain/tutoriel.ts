/**
 * Les leçons du tutoriel : une explication, une seule fois, au bon moment.
 *
 * Le principe est celui des jeux : on n'explique pas une mécanique dans un
 * manuel qu'on lit avant de jouer, on l'explique à la seconde où le joueur
 * en a besoin, puis on se tait pour toujours. Chaque leçon est donc liée à
 * un geste précis, désigne l'élément dont elle parle, et disparaît une fois
 * comprise.
 *
 * `cible` est un sélecteur CSS posé sur l'élément à mettre en évidence. Si
 * l'élément n'est pas à l'écran au moment du déclenchement, la leçon ne
 * s'affiche pas et reste due : mieux vaut l'expliquer plus tard que de
 * montrer du doigt un endroit vide.
 */

export interface Lecon {
  id: string
  titre: string
  corps: string
  /** Sélecteur de l'élément à éclairer. Absent : la leçon se pose au centre. */
  cible?: string
  /** Ce qui est demandé, en une ligne. */
  geste?: string
}

export const LECONS: Record<string, Lecon> = {
  pointage: {
    id: 'pointage',
    titre: 'Dire qu’une charge est réglée',
    corps:
      'Un montant saisi dit ce que la charge coûte, pas qu’elle est payée. Touchez le billet pour la pointer : elle passe en « Payé » et quitte votre disponible à ce jour.',
    cible: '[data-lecon="pointage"]',
    geste: 'Touchez le billet quand c’est réglé',
  },
  prevuReel: {
    id: 'prevuReel',
    titre: 'Deux lectures du même mois',
    corps:
      '« Prévu », c’est ce que vous attendez du mois avant de le vivre. « Réel », c’est ce que vous y avez mis. L’écart entre les deux est tout l’intérêt du suivi.',
    cible: '[data-lecon="prevu-reel"]',
    geste: 'Basculez d’une vue à l’autre',
  },
  operation: {
    id: 'operation',
    titre: 'Enregistrer ce qui bouge',
    corps:
      'Une opération, c’est de l’argent qui est entré ou sorti. Choisissez d’abord le sens — une rentrée ou une dépense — puis la catégorie : le montant va se poser tout seul au bon endroit du mois.',
    cible: '[data-lecon="sens"]',
    geste: 'Commencez par le sens',
  },
  echeance: {
    id: 'echeance',
    titre: 'Poser une échéance à l’avance',
    corps:
      'Une échéance posée au calendrier préremplit les mois à venir. C’est ce qui permet à l’application de vous dire, en février, ce que coûtera juin.',
    cible: '[data-lecon="echeance"]',
  },
  projet: {
    id: 'projet',
    titre: 'Une caisse par projet',
    corps:
      'Un projet est une caisse : on y ajoute une somme quand on met de côté, on en retire une quand on puise dedans. Le solde affiché est ce qu’il reste vraiment dans la caisse.',
    cible: '[data-lecon="projet"]',
  },
  cloture: {
    id: 'cloture',
    titre: 'Clôturer, c’est archiver',
    corps:
      'La clôture fige le mois et le range dans votre historique. Elle vous montre d’abord les écarts avec vos prévisions, et ce qui reste à pointer. Rien n’est définitif : un mois clôturé se rouvre.',
    cible: '[data-lecon="cloture"]',
  },
}

export const ORDRE = Object.keys(LECONS)
