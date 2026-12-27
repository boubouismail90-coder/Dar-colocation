import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIXE = 'dar/';
const CLE_MIGRATION_UTILISATEURS = `${PREFIXE}migrations/user-data-v1`;
const TRANCHES_PERSONNELLES_HISTORIQUES = ['group', 'chores'];
const ecrituresEnCours = new Map();

export function cleDonneesUtilisateur(utilisateurId, nomSlice) {
  if (utilisateurId === null || utilisateurId === undefined || utilisateurId === '') {
    throw new Error('Un identifiant utilisateur est requis pour isoler les données.');
  }
  return `${PREFIXE}users/${encodeURIComponent(String(utilisateurId))}/${nomSlice}`;
}

async function lireEntree(cle) {
  const json = await AsyncStorage.getItem(cle);
  return {
    existe: json !== null,
    valeur: json === null ? null : JSON.parse(json),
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
    .then(() => AsyncStorage.setItem(cle, json));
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

// API historique : les données globales restantes (notamment auth) gardent
// leur clé dar/<slice> afin de ne pas casser les sauvegardes existantes.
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

// Chargement strict pour l'initialisation: une erreur ne doit pas être
// confondue avec une première installation et conduire à remplacer auth.
export async function chargerSliceStrict(nomSlice) {
  return (await lireEntree(`${PREFIXE}${nomSlice}`)).valeur;
}

export async function sauvegarderDonneesUtilisateur(utilisateurId, nomSlice, donnees) {
  return ecrireEntree(cleDonneesUtilisateur(utilisateurId, nomSlice), donnees);
}

// Cette lecture rejette les erreurs de stockage pour qu'un échec de lecture
// ne soit jamais pris pour une absence de données puis sauvegardé comme vide.
export async function chargerDonneesUtilisateur(utilisateurId, nomSlice) {
  return (await lireEntree(cleDonneesUtilisateur(utilisateurId, nomSlice))).valeur;
}

export async function existeDonneesUtilisateur(utilisateurId, nomSlice) {
  return (await lireEntree(cleDonneesUtilisateur(utilisateurId, nomSlice))).existe;
}

/**
 * Copie les anciennes clés globales vers le compte propriétaire une seule fois.
 * Elle vérifie toutes les destinations avant d'écrire, ne remplace jamais une
 * clé déjà présente et ne supprime aucune clé historique.
 */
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
