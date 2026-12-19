import AsyncStorage from '@react-native-async-storage/async-storage';

// Préfixe commun défini par le groupe pour éviter les conflits de clés
const PREFIXE = 'dar/';

// Sauvegarde un slice en JSON dans AsyncStorage
export async function sauvegarderSlice(nomSlice, donnees) {
  try {
    const json = JSON.stringify(donnees);
    await AsyncStorage.setItem(`${PREFIXE}${nomSlice}`, json);
  } catch (erreur) {
    // On évite de faire crasher l'app si le stockage échoue
    console.error(`Erreur de sauvegarde (${nomSlice}) :`, erreur);
  }
}

// Charge un slice depuis AsyncStorage (renvoie null s'il n'existe pas encore)
export async function chargerSlice(nomSlice) {
  try {
    const json = await AsyncStorage.getItem(`${PREFIXE}${nomSlice}`);
    return json ? JSON.parse(json) : null;
  } catch (erreur) {
    console.error(`Erreur de chargement (${nomSlice}) :`, erreur);
    return null;
  }
}