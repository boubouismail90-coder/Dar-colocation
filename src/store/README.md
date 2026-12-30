# Base de données locale SQLite

L’application utilise SQLite avec le module Expo `expo-sqlite`. Le fichier de
base local s’appelle `dar-colocation.db` et ne dépend pas d’un serveur distant.

## Schéma utilisé

`database.js` crée une table unique, adaptée à la forme actuelle des états
Redux :

```sql
CREATE TABLE app_storage (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

La colonne `value` contient le JSON d’une tranche Redux. Les clés séparent les
données par utilisateur :

| Clé | Données |
| --- | --- |
| `dar/auth` | Comptes locaux et compte connecté |
| `dar/users/<id>/group` | Groupe du compte |
| `dar/users/<id>/chores` | Tâches de ménage du compte |
| `dar/users/<id>/announcements` | Annonces du compte |

## Rôle des fichiers

- `database.js` ouvre la base une seule fois et crée la table.
- `storage.js` écrit et lit les valeurs JSON avec des requêtes SQL paramétrées.
- `store.js` demande une sauvegarde après une action Redux.
- `App.js` charge les données avant d’afficher la navigation.
- `accountSession.js` sauvegarde les données du compte courant, vide la mémoire
  et charge les données du compte suivant.
- `metro.config.js` permet à SQLite WebAssembly de fonctionner dans le
  navigateur avec les en-têtes nécessaires.

## Anciennes données AsyncStorage

Au premier lancement après l’installation, `migrerAsyncStorageVersSQLite()`
copie les anciennes clés `dar/` dans SQLite. Elle ne remplace pas une clé déjà
présente dans SQLite et n’efface pas AsyncStorage. Un marqueur écrit dans la
base empêche de refaire la migration aux prochains lancements.

Pour expliquer le choix simplement : Redux garde les données en mémoire pour
mettre l’interface à jour rapidement; SQLite les conserve localement après
fermeture de l’application. AsyncStorage sert uniquement à importer les
anciennes données déjà enregistrées.
