import * as SQLite from 'expo-sqlite';

export const DATABASE_NAME = 'dar-colocation.db';
export const TABLE_NAME = 'app_storage';

// Promise mémorisée pour ne pas ouvrir plusieurs connexions SQLite en parallèle
let databasePromise;

// Ouvre la base SQLite locale et crée la table clé/valeur au premier lancement
export function ouvrirBaseDeDonnees() {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DATABASE_NAME)
      .then(async (database) => {
        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
            key TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
          PRAGMA user_version = 1;
        `);
        return database;
      })
      .catch((erreur) => {
        databasePromise = undefined;
        throw erreur;
      });
  }

  return databasePromise;
}
