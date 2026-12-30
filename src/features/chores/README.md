# Interface Ménage — explication simple

## À quoi sert cette interface ?

Elle aide les colocataires à organiser les tâches de la maison. On peut créer
une tâche, choisir son responsable, ajouter une date limite, la terminer, la
modifier ou la supprimer.

## Ce qu’on voit à l’écran

- Un résumé du nombre de tâches **à faire** et **terminées**.
- Un bouton **+** qui ouvre le formulaire.
- Un formulaire avec titre, description, responsable et date facultative.
- Trois filtres : **Toutes**, **À faire**, **Terminées**.
- Une carte par tâche, avec les boutons terminer/rouvrir, modifier et supprimer.
- Un appui sur le titre affiche les détails.

La date se saisit simplement au format `JJ/MM/AAAA`, par exemple `25/12/2026`.
Quand on laisse le champ vide, la tâche n’a pas de date limite. Le responsable
est proposé à tour de rôle parmi les colocataires.

## Fichiers et responsabilités

- `screens/MenageScreen.js` : affiche l’interface et gère temporairement les
  valeurs du formulaire avec `useState`.
- `choresSlice.js` : contient la liste des tâches et les règles pour les
  ajouter, modifier, supprimer, terminer, rouvrir et restaurer.
- `src/store/store.js` : enregistre `choresSlice` dans Redux et demande la
  sauvegarde des données.
- `src/store/storage.js` et `src/store/database.js` : sauvegardent et lisent
  les données dans SQLite sur l’appareil.
- `src/navigation/RootNavigator.js` : relie l’onglet **Ménage** à l’écran.

## Forme d’une tâche

```js
{
  id: 'identifiant',
  titre: 'Nettoyer la cuisine',
  description: 'Essuyer le plan de travail',
  membreId: 'identifiant-du-colocataire',
  dateEcheance: '2026-12-25', // ou null
  terminee: false,
  dateCreation: '2026-12-20T10:00:00.000Z'
}
```

## Parcours des données

1. La personne remplit le formulaire dans `MenageScreen.js`.
2. Le bouton **Ajouter la tâche** envoie les valeurs avec `dispatch`.
3. `choresSlice.js` vérifie le titre et le responsable, puis modifie la liste.
4. Redux met l’écran à jour et `store.js` demande l’écriture dans SQLite.
5. Au prochain lancement, `App.js` relit les tâches et les restaure dans Redux.

## Présentation orale possible

« Mon interface Ménage permet de répartir les tâches entre les colocataires.
L’écran gère le formulaire et les filtres. Redux conserve la liste et change
l’état d’une tâche quand on l’ajoute, la modifie, la termine ou la supprime.
Enfin, SQLite garde les tâches localement pour les retrouver après fermeture
de l’application. »
