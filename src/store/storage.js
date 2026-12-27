import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SQLite from 'expo-sqlite';

const PREFIXE = 'dar/';
const NOM_BASE = 'dar.db';
const CLEFS_LEGACY = ['dar/auth', 'dar/group', 'dar/expenses'];

let databasePromise;

async function ouvrirBaseLocale() {
  const database = await SQLite.openDatabaseAsync(NOM_BASE);
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS app_state (
      cle TEXT PRIMARY KEY NOT NULL,
      valeur TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Conserve les données écrites par l’ancienne version AsyncStorage.
  const anciennesValeurs = await AsyncStorage.multiGet(CLEFS_LEGACY);
  for (const [cle, valeur] of anciennesValeurs) {
    if (valeur !== null) {
      await database.runAsync(
        'INSERT OR IGNORE INTO app_state (cle, valeur) VALUES (?, ?)',
        cle,
        valeur
      );
    }
  }

  return database;
}

export function obtenirBaseLocale() {
  if (!databasePromise) {
    databasePromise = ouvrirBaseLocale().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

export async function sauvegarderSlice(nomSlice, donnees) {
  const cle = `${PREFIXE}${nomSlice}`;
  const json = JSON.stringify(donnees);

  try {
    const database = await obtenirBaseLocale();
    await database.runAsync(
      `INSERT INTO app_state (cle, valeur, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur, updated_at = CURRENT_TIMESTAMP`,
      cle,
      json
    );
  } catch (error) {
    console.error(`Erreur de sauvegarde (${nomSlice}) :`, error);
  }
}

export async function chargerSlice(nomSlice) {
  const cle = `${PREFIXE}${nomSlice}`;

  try {
    const database = await obtenirBaseLocale();
    const ligne = await database.getFirstAsync(
      'SELECT valeur FROM app_state WHERE cle = ?',
      cle
    );
    return ligne?.valeur ? JSON.parse(ligne.valeur) : null;
  } catch (error) {
    console.error(`Erreur de chargement (${nomSlice}) :`, error);
    return null;
  }
}
