# Module Ménage

Ce module permet aux colocataires de gérer leurs tâches de ménage depuis l’onglet **Ménage**.

## Architecture

- `choresSlice.js` contient la liste `taches` et les reducers Redux pour créer, modifier, supprimer, terminer, rouvrir et restaurer une tâche.
- `screens/MenageScreen.js` affiche le formulaire, les filtres et les cartes. Il lit Redux avec `useSelector` et envoie les actions avec `useDispatch`.
- `../../store/store.js` enregistre le reducer sous `state.chores` et sauvegarde cette partie de l’état dans AsyncStorage.
- `../../../App.js` charge `dar/chores` au démarrage, avant d’afficher les écrans.
- `../../navigation/RootNavigator.js` relie le tab Ménage à `MenageScreen`.

## Données d’une tâche

```js
{
  id: 'identifiant unique',
  titre: 'Nettoyer la cuisine',
  description: 'Essuyer le plan de travail',
  membreId: 'identifiant venant de state.group.groupe.membres',
  dateEcheance: '2026-12-31', // ou null
  terminee: false,
  dateCreation: '2026-12-25T12:00:00.000Z'
}
```

L’interface ne maintient pas sa propre copie des membres. Elle retrouve le nom affiché en cherchant `membreId` dans `state.group.groupe.membres`. Si un membre est retiré après l’attribution, sa tâche reste présente et indique « Membre indisponible ».

## Actions Redux

| Action | Rôle |
| --- | --- |
| `ajouterTache(payload)` | Ajoute une tâche valide avec son état initial et sa date de création. |
| `modifierTache(payload)` | Met à jour le titre, la description, le membre et l’échéance; garde la date de création et l’état. |
| `supprimerTache(id)` | Retire la tâche portant cet identifiant. |
| `validerTache(id)` | Passe `terminee` à `true`. |
| `reouvrirTache(id)` | Passe `terminee` à `false`. |
| `hydraterChores(donnees)` | Restaure les tâches venant du stockage. |

Redux Toolkit utilise Immer : les reducers peuvent écrire comme `tache.terminee = true`; Immer produit une nouvelle version immuable de l’état.

## Sauvegarde et chargement

Le helper partagé `sauvegarderSlice` transforme l’objet en JSON et l’écrit sous `dar/chores`. `chargerSlice('chores')` lit la même clé et transforme le JSON en objet. `App.js` attend les trois lectures avant le rendu de la navigation, puis restaure chores en premier. Cela évite qu’une autre action de restauration fasse sauvegarder `taches: []` avant la lecture des tâches enregistrées. La souscription du store sauvegarde ensuite les slices après chaque action Redux.

## Flux des données

```text
Interaction (formulaire, filtre, bouton d’état)
                    ↓
MenageScreen (état local du formulaire + dispatch)
                    ↓
choresSlice (reducer correspondant)
                    ↓
Redux Store: state.chores.taches
             ↙                       ↘
      écran actualisé          store.subscribe()
                                      ↓
                         sauvegarderSlice('chores', ...)
                                      ↓
                         AsyncStorage: dar/chores
```

L’écran lit aussi `state.group.groupe.membres` pour les choix d’attribution et le nom du membre sur chaque tâche.

## Vérifications manuelles

1. Se connecter, ouvrir **Groupe**, créer une colocation et ajouter au moins un membre.
2. Ouvrir **Ménage**, créer une tâche avec titre, description, membre et échéance facultative.
3. Toucher le titre pour afficher les détails; utiliser le crayon pour modifier et la corbeille pour demander confirmation puis supprimer.
4. Toucher le cercle pour terminer la tâche; toucher la coche pour la rouvrir.
5. Essayer les filtres **Toutes**, **À faire** et **Terminées**, y compris lorsqu’un filtre ne contient aucune tâche.
6. Fermer puis relancer l’application et vérifier que les tâches sont toujours présentes.
7. Vérifier le cas sans groupe/membre : le formulaire explique où ajouter un membre et n’enregistre pas une attribution invalide.

Ces étapes décrivent les vérifications à effectuer sur appareil ou simulateur; elles ne signifient pas qu’un test manuel a déjà été exécuté.
