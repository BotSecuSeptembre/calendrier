# Calendrier de l'Avent de Poudlard

## Ouvrir le calendrier
Double-cliquez sur `index.html` : il s'ouvre dans votre navigateur.
Dans VS Code, vous pouvez aussi utiliser l'extension « Live Server » (clic droit sur index.html → Open with Live Server) : la page se recharge toute seule à chaque modification.

## Modifier les lettres → `lettres.js`
C'est le seul fichier à modifier. Chaque jour ressemble à ça :

    5: {
      titre: "Mon titre",
      texte: `
        Premier paragraphe.

        Deuxième paragraphe (une ligne vide les sépare).
      `,
      signature: "Signé : moi",
      image: "images/photo.jpg",   // facultatif
    },

Pour ajouter une image : mettez-la dans le dossier `images/`, puis ajoutez la ligne `image`.

## Réglages (en haut de `lettres.js`)
- `initialeSceau` : la lettre gravée dans la cire (actuellement « Z »)
- `couleurSceau` : la couleur de la cire
- `modeTest: true` : toutes les cases s'ouvrent tout de suite (pratique pour vérifier). **Remettez `false` avant d'offrir le calendrier !**
- `melangerCases`, `neige`, `bougies` : true / false

## Autres fichiers
- `style.css` : les couleurs et les animations (les couleurs principales sont en haut du fichier)
- `script.js` : le fonctionnement (pas besoin d'y toucher)

## Bon à savoir
- Une case ne s'ouvre qu'à partir de son jour (selon la date de l'ordinateur).
- Le navigateur se souvient des lettres déjà ouvertes. Le lien « Refermer toutes les lettres », en bas de la page, remet tout à zéro.
- Pour offrir le calendrier, envoyez le dossier complet (tous les fichiers ensemble).
