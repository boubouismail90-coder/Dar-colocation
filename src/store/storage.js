import AsyncStorage from '@react-native-async-storage/async-storage';
import { ouvrirBaseDeDonnees, TABLE_NAME } from './database';

const PREFIXE = 'dar/';
const CLE_MIGRATION_SQLITE = `${PREFIXE}migrations/async-storage-sqlite-v1`;
const CLE_MIGRATION_UTILISATEURS = `${PREFIXE}migrations/user-data-v1`;
const TRANCHES_PERSONNELLES_HISTORIQUES = [
  'group',
  'chores',
  'announcements',
  'shopping',
  'expenses',
];
const ecrituresEnCours = new Map();

export function cleDonneesUtilisateur(utilisateurId, nomSlice) {
  if (utilisateurId === null || utilisateurId === undefined || utilisateurId === '') {
    throw new Error('Un identifiant utilisateur est requis pour isoler les données.');
  }
  return `${PREFIXE}users/${encodeURIComponent(String(utilisateurId))}/${nomSlice}`;
}

async function lireEntree(cle) {
  const database = await ouvrirBaseDeDonnees();
  const ligne = await database.getFirstAsync(
    `SELECT value FROM ${TABLE_NAME} WHERE key = ? LIMIT 1`,
    cle
  );
  return {
    existe: Boolean(ligne),
    valeur: ligne ? JSON.parse(ligne.value) : null,
  };
}

async function ecrireEntree(cle, donnees) {
  let json;
  try {
    json = JSON.stringify(donnees);
  } catch (erreur) {
    console.error(`Erreur de sérialisation (${cle}) :`, erreur);
    return false;
  }

  const precedente = ecrituresEnCours.get(cle) || Promise.resolve();
  const ecriture = precedente
    .catch(() => undefined)
    .then(async () => {
      const database = await ouvrirBaseDeDonnees();
      await database.runAsync(
        `INSERT INTO ${TABLE_NAME} (key, value, updated_at)
         VALUES (?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(key) DO UPDATE SET
           value = excluded.value,
           updated_at = CURRENT_TIMESTAMP`,
        cle,
        json
      );
    });
  ecrituresEnCours.set(cle, ecriture);

  try {
    await ecriture;
    return true;
  } catch (erreur) {
    console.error(`Erreur de sauvegarde (${cle}) :`, erreur);
    return false;
  } finally {
    if (ecrituresEnCours.get(cle) === ecriture) {
      ecrituresEnCours.delete(cle);
    }
  }
}

/**
 * Copie les anciennes valeurs AsyncStorage vers SQLite sans supprimer ni
 * remplacer de données déjà présentes dans la base. En cas d’interruption,
 * le marqueur n’est pas écrit et la copie peut reprendre au prochain lancement.
 */
export async function migrerAsyncStorageVersSQLite() {
  const marqueur = await lireEntree(CLE_MIGRATION_SQLITE);
  if (marqueur.valeur?.terminee) {
    return { dejaMigree: true, nombreCopie: 0 };
  }

  const database = await ouvrirBaseDeDonnees();
  const toutesLesCles = await AsyncStorage.getAllKeys();
  const anciennesCles = toutesLesCles.filter(
    (cle) => cle.startsWith(PREFIXE) && cle !== CLE_MIGRATION_SQLITE
  );
  let nombreCopie = 0;

  for (const cle of anciennesCles) {
    const json = await AsyncStorage.getItem(cle);
    if (json === null) continue;

    // Les clés de Dar contiennent du JSON; vérifier avant de le copier.
    JSON.parse(json);
    const resultat = await database.runAsync(
      `INSERT OR IGNORE INTO ${TABLE_NAME} (key, value) VALUES (?, ?)`,
      cle,
      json
    );
    nombreCopie += resultat.changes;
  }

  const marqueurSauvegarde = await ecrireEntree(CLE_MIGRATION_SQLITE, {
    version: 1,
    terminee: true,
    dateMigration: new Date().toISOString(),
  });
  if (!marqueurSauvegarde) {
    throw new Error('Le transfert des données vers SQLite n’a pas pu être terminé.');
  }

  return { dejaMigree: false, nombreCopie };
}

// L’authentification reste sous la clé globale dar/auth.
export async function sauvegarderSlice(nomSlice, donnees) {
  return ecrireEntree(`${PREFIXE}${nomSlice}`, donnees);
}

export async function chargerSlice(nomSlice) {
  try {
    return (await lireEntree(`${PREFIXE}${nomSlice}`)).valeur;
  } catch (erreur) {
    console.error(`Erreur de chargement (${nomSlice}) :`, erreur);
    return null;
  }
}

// Le chargement strict sert à l’initialisation : une erreur SQLite ne doit pas
// être confondue avec une première installation sans compte enregistré.
export async function chargerSliceStrict(nomSlice) {
  return (await lireEntree(`${PREFIXE}${nomSlice}`)).valeur;
}

export async function sauvegarderDonneesUtilisateur(utilisateurId, nomSlice, donnees) {
  return ecrireEntree(cleDonneesUtilisateur(utilisateurId, nomSlice), donnees);
}

export async function chargerDonneesUtilisateur(utilisateurId, nomSlice) {
  return (await lireEntree(cleDonneesUtilisateur(utilisateurId, nomSlice))).valeur;
}

export async function existeDonneesUtilisateur(utilisateurId, nomSlice) {
  return (await lireEntree(cleDonneesUtilisateur(utilisateurId, nomSlice))).existe;
}

/** Copie les anciennes clés globales vers le compte propriétaire une seule fois. */
export async function migrerDonneesGlobalesUtilisateur(utilisateurId) {
  const marqueur = await lireEntree(CLE_MIGRATION_UTILISATEURS);
  if (marqueur.existe) {
    return { dejaMigree: true, proprietaireId: marqueur.valeur?.proprietaireId ?? null };
  }
  if (utilisateurId === null || utilisateurId === undefined || utilisateurId === '') {
    return { dejaMigree: false, proprietaireId: null };
  }

  const transferts = [];
  for (const nomSlice of TRANCHES_PERSONNELLES_HISTORIQUES) {
    const [ancienneEntree, destination] = await Promise.all([
      lireEntree(`${PREFIXE}${nomSlice}`),
      lireEntree(cleDonneesUtilisateur(utilisateurId, nomSlice)),
    ]);
    if (ancienneEntree.existe && ancienneEntree.valeur !== null && !destination.existe) {
      transferts.push({
        cle: cleDonneesUtilisateur(utilisateurId, nomSlice),
        valeur: ancienneEntree.valeur,
      });
    }
  }

  for (const transfert of transferts) {
    const sauvegardeReussie = await ecrireEntree(transfert.cle, transfert.valeur);
    if (!sauvegardeReussie) {
      throw new Error('La migration des anciennes données a échoué; les clés d’origine sont conservées.');
    }
  }

  const proprietaireId = String(utilisateurId);
  const marqueurSauvegarde = await ecrireEntree(CLE_MIGRATION_UTILISATEURS, {
    version: 1,
    proprietaireId,
    dateMigration: new Date().toISOString(),
  });
  if (!marqueurSauvegarde) {
    throw new Error('Le marqueur de migration n’a pas pu être sauvegardé.');
  }

  return {
    dejaMigree: false,
    proprietaireId,
    slicesCopiees: transferts.map((transfert) => transfert.cle),
  };
}
