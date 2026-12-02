/* =====================================================================
   ✉️  LETTRES.JS — LE SEUL FICHIER À MODIFIER POUR PERSONNALISER
   =====================================================================

   1) CONFIG : les réglages généraux (titre, année, lettre du sceau...)
   2) LETTRES : le contenu des 24 lettres (une par jour)

   Pour chaque lettre :
     titre     : le titre en haut de la lettre
     texte     : le contenu. Écrivez librement :
                 - une LIGNE VIDE = nouveau paragraphe
                 - une ligne qui commence par "—" ou "-" = élément de liste
                 - pour forcer un retour à la ligne ailleurs : <br>
                 Vous pouvez aussi utiliser du HTML : <b>gras</b>,
                 <i>italique</i>, <u>souligné</u>...
     signature : la signature en bas (facultatif)
     image     : (facultatif) chemin d'une image, ex : "images/jour1.jpg"

   ⚠️ Le texte est entre deux accents graves ` ... ` (AltGr + 7 sur un
      clavier français). Vous pouvez donc écrire des apostrophes ' et
      des guillemets " librement à l'intérieur.
   ===================================================================== */

const CONFIG = {
  titre: "Le Calendrier de l'Avent de Poudlard",
  sousTitre: "Chaque jour, un hibou vous apporte une lettre…",

  initialeSceau: "Z",     // La lettre gravée dans le sceau de cire
  couleurSceau: "#8e1b1b", // Couleur de la cire (ex : "#1b5e20" pour du vert)

  annee: 2026,            // Année du calendrier
  mois: 12,               // 12 = décembre

  // true  = toutes les cases s'ouvrent, quelle que soit la date (pour tester)
  // false = une case ne s'ouvre qu'à partir de son jour
  modeTest: false,

  melangerCases: false,   // false = cases de 1 à 24 dans l'ordre, true = dans le désordre
  neige: true,            // true = flocons de neige qui tombent
  bougies: true,          // true = bougies flottantes
};


const LETTRES = {

  1: {
    titre: "Votre lettre d'admission",
    texte: `
      Chère sorcière, cher sorcier,

      Nous avons le plaisir de vous informer que vous avez été admis(e) au
      Calendrier de l'Avent de l'École de Sorcellerie.

      Chaque jour jusqu'à Noël, un hibou vous apportera une lettre scellée.
      Ne l'ouvrez pas avant l'heure : les sortilèges de verrouillage
      sont très susceptibles.

      Veuillez agréer l'expression de nos sentiments magiques les meilleurs.
    `,
    signature: "Ton amoureux, Noah.",
  },

  2: {
    titre: "La liste des fournitures",
    texte: `
      Pour bien commencer ce mois de décembre, vous aurez besoin de :

      — Beaucoup d'amour.
      — Enormement de chocolats.
      — Votre personne préférée
      — De la joie de vivre.

      N'oubliez pas de vous amuser.
    `,
    signature: "Ton amoureux, Noah.",
  },

  3: {
    titre: "Le Choixpeau a parlé",
    texte: `
      Après une longue réflexion (et quelques marmonnements),
      le Choixpeau a rendu son verdict :

      <b>Vous serez dans la maison du Courage ET de la Gourmandise.</b>

      C'est une maison très rare. Félicitations !
    `,
    signature: "Ton amoureux, Noah.",
  },

  4: {
    titre: "Leçon de potions",
    texte: `
      Recette du jour : <i>l'Élixir de Bonne Humeur</i>.

      Prennez une pincée d'amour,
      puis une pincée de cannelle et un nuage de chantilly.
      Remuez trois fois dans le sens des aiguilles d'une montre.

      À consommer sans modération.
    `,
    signature: "Ton amoureux, Noah.",
  },

  5: {
    titre: "Un message du garde-chasse",
    texte: `
      Bonjour à toi !

      Les sombrals ont été très sages cette semaine, et j'ai trouvé
      un petit dragon perdu dans la forêt. Ne le dis à personne, hein ?

      Passe prendre le thé à la cabane quand tu veux.
      Les gâteaux sont un peu durs, mais ils sont faits avec amour par un patissier célébre (Noah).
    `,
    signature: "Ton amoureux, Noah.",
  },

  6: {
    titre: "Le premier match de l'hiver",
    texte: `
      Le match de Quidditch de cet après-midi a été interrompu
      par une bataille de boules de neige générale.

      Score final : tout le monde est mouillé, tout le monde a ri.
    `,
    signature: "Ton amoureux, Noah.",
  },

  7: {
    titre: "Sortilèges et enchantements",
    texte: `
      Exercice du jour : faire léviter une plume.

      Rappel important : c'est le poignet qui bouge, pas tout le bras.
      Et on prononce clairement, sans se presser.

      Bonus : si vous réussissez, offrez-vous un bonbon.
    `,
    signature: "Ton amoureux, Noah.",
  },

  8: {
    titre: "Une sortie au village",
    texte: `
      Votre autorisation de sortie au village est signée !

      Au programme : boutique de farces, confiserie,
      et une grande chope de bièraubeurre bien chaude.
    `,
    signature: "Ton amoureux, Noah.",
  },

  9: {
    titre: "Le saviez-vous ?",
    texte: `
      Les escaliers du château changent de place environ
      quarante-sept fois par jour.

      Si vous êtes en retard en cours aujourd'hui, vous avez désormais
      une excuse officielle.
    `,
    signature: "La Bibliothécaire",
  },

  10: {
    titre: "Botanique d'hiver",
    texte: `
      Les mandragores ont attrapé un rhume. Elles éternuent
      très fort : pensez à vos cache-oreilles.

      Le gui de la serre numéro trois est prêt. Méfiez-vous :
      il est enchanté et suit les couples dans les couloirs.
    `,
    signature: "La Professeure de Botanique",
  },

  11: {
    titre: "La carte secrète",
    texte: `
      Je jure solennellement que ce petit mot est plein de bonnes intentions.

      Aujourd'hui, une surprise vous attend quelque part…
      Cherchez bien !
    `,
    signature: "Quatre farceurs anonymes",
  },

  12: {
    titre: "Mi-parcours !",
    texte: `
      Déjà douze lettres ouvertes ! Vous êtes à mi-chemin de Noël.

      Pour fêter ça, la Grande Salle sera décorée de douze sapins
      et d'une neige enchantée qui ne mouille pas.
    `,
    signature: "Le Directeur",
  },

  13: {
    titre: "Défense contre les forces du mal",
    texte: `
      Le meilleur sortilège contre la grisaille de l'hiver ?

      Pensez à votre souvenir le plus heureux… et gardez-le bien au chaud.
    `,
    signature: "Le Professeur de Défense",
  },

  14: {
    titre: "Courrier des hiboux",
    texte: `
      Votre hibou a demandé une augmentation.

      Il réclame deux biscuits de plus par lettre livrée et un coussin
      plus moelleux dans la volière. La direction étudie sa demande.
    `,
    signature: "Le Service Postal",
  },

  15: {
    titre: "Leçon d'astronomie",
    texte: `
      Ce soir, levez les yeux vers le ciel.

      Si vous voyez une étoile filante, faites un vœu.
      Si vous voyez un balai, faites coucou.
    `,
    signature: "La Professeure d'Astronomie",
  },

  16: {
    titre: "Les dragées surprises",
    texte: `
      Attention, le paquet de dragées de cette année contient
      des parfums inédits : sapin, pain d'épices, chaussette de laine…

      Bonne chance !
    `,
    signature: "Ton amoureux, Noah.",
  },

  17: {
    titre: "La salle sur demande",
    texte: `
      Aujourd'hui, la salle sur demande s'est transformée
      en salon douillet avec cheminée, plaids et pile de livres.

      Elle vous attend. Il suffit d'y penser très fort.
    `,
    signature: "Un elfe de maison bienveillant",
  },

  18: {
    titre: "Métamorphose",
    texte: `
      Exercice du jour : transformer une journée ordinaire
      en journée extraordinaire.

      Ingrédients nécessaires : un sourire, un compliment,
      et une petite douceur.
    `,
    signature: "La Professeure de Métamorphose",
  },

  19: {
    titre: "Le bal de Noël approche",
    texte: `
      Sortez vos plus belles robes de soirée !

      Le bal aura lieu dans la Grande Salle. Les cours de danse
      sont obligatoires… même pour ceux qui ont deux pieds gauches.
    `,
    signature: "Le Comité des Festivités",
  },

  20: {
    titre: "Un pull tricoté main",
    texte: `
      Un colis est arrivé pour vous : un pull de Noël tricoté main,
      avec une grande initiale brodée sur le devant.

      Il gratte un peu, mais il tient tellement chaud.
    `,
    signature: "Ton amoureux, Noah.",
  },

  21: {
    titre: "Le solstice d'hiver",
    texte: `
      C'est la nuit la plus longue de l'année.

      Allumez une bougie, faites un vœu, et souvenez-vous :
      à partir de demain, la lumière revient un peu chaque jour.
    `,
    signature: "Les Fantômes du château",
  },

  22: {
    titre: "Le train du retour",
    texte: `
      Le train pour les vacances part de la voie secrète
      à onze heures précises.

      N'oubliez pas : il faut foncer droit sur le mur, sans hésiter.
    `,
    signature: "Le Chef de Gare",
  },

  23: {
    titre: "La veille de la veille",
    texte: `
      Plus qu'un dodo avant le réveillon !

      Les elfes de maison préparent déjà les dindes rôties,
      les puddings et les montagnes de chocolats.
    `,
    signature: "Les Cuisines du château",
  },

  24: {
    titre: "Joyeux Noël !",
    texte: `
      Ma très chère sorcière, mon très cher sorcier,

      Ce calendrier touche à sa fin, mais la magie, elle, ne s'arrête jamais.
      Elle se cache dans les petits moments, les rires partagés
      et les gens que l'on aime, sache que je t'aime et que je suis fier de toi.

      Joyeux Noël, et que cette nouvelle année soit pleine d'enchantements.

      <b>Avec tout mon amour.</b>
    `,
    signature: "Ton amour, encore une fois.",
  },

};
