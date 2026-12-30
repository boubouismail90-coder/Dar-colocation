# Interface Accueil et annonces

Cette partie affiche le tableau de bord de la colocation et permet aux membres
de publier ou supprimer des annonces. Elle reprend la fonctionnalité du
`feat/announcements` de GitHub et la branche au système de comptes et de
sauvegarde déjà présent dans l’application.

## Fichiers

- `screens/AccueilScreen.js` : écran Accueil, cartes de résumé et liste des
  annonces. Les cartes Ménage et Groupe lisent les données Redux existantes.
  Les cartes Dépenses et Courses affichent « Bientôt disponible » tant que ces
  modules ne sont pas enregistrés dans le store.
- `screens/AjouterAnnonceScreen.js` : formulaire de publication. Il garde le
  titre et le message dans l’état local du formulaire, vérifie qu’ils ne sont
  pas vides, puis envoie l’annonce à Redux.
- `announcementsSlice.js` : état Redux et trois actions : ajouter, supprimer
  et restaurer les annonces sauvegardées.
- `src/components/CarteStat.js` : carte réutilisable pour afficher un titre,
  une icône, une valeur et un détail.
- `src/navigation/RootNavigator.js` : place le tableau de bord et le formulaire
  dans la navigation de l’onglet Accueil.
- `src/store/store.js`, `src/store/storage.js`, `src/store/accountSession.js`
  et `App.js` : enregistrent, isolent, chargent et restaurent les annonces du
  compte actif.

## Parcours d’une annonce

1. Dans Accueil, le bouton **Nouvelle** ouvre `AjouterAnnonceScreen`.
2. Le formulaire vérifie le titre et le message, puis crée un identifiant, la
   date et les informations de l’auteur.
3. `dispatch(ajouterAnnonce(...))` envoie l’objet à `announcementsSlice.js`.
4. Le reducer nettoie les espaces, refuse les annonces incomplètes ou les IDs
   en double, puis place la nouvelle annonce au début de la liste.
5. L’abonnement Redux dans `store.js` sauvegarde l’état sous la clé du compte
   actif. Accueil se met à jour automatiquement grâce à `useSelector`.

## Forme des données

```js
{
  id: 'identifiant-unique',
  titre: 'Coupure d’eau demain',
  message: 'La coupure est prévue entre 9 h et midi.',
  auteurId: 'id-du-compte',
  auteurNom: 'Prénom Nom',
  date: '2026-12-30T10:00:00.000Z'
}
```

La clé de stockage est construite avec l’identifiant utilisateur et le nom de
la tranche `announcements`. Au changement de compte, `accountSession.js`
sauvegarde le compte courant, vide ses annonces en mémoire, puis charge celles
du compte suivant. Les anciennes annonces globales sont copiées une seule fois
vers le compte propriétaire par la migration du stockage.

## Comment présenter cette interface

- **AccueilScreen** lit les données avec `useSelector` et ouvre les onglets ou
  le formulaire avec `navigation.navigate`.
- **AjouterAnnonceScreen** gère uniquement les champs temporaires avec
  `useState`; les données définitives vont dans Redux avec `dispatch`.
- **announcementsSlice** est la source centrale de vérité : ses reducers
  décrivent comment la liste change.
- **store.js** relie le reducer à Redux et déclenche la sauvegarde après une
  action.
- **App.js** recharge les annonces au lancement afin que la liste reste
  présente après fermeture puis réouverture de l’application.
