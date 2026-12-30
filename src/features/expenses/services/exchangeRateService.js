// API REST publique gratuite pour récupérer les taux de change en direct
const URL_TAUX = 'https://open.er-api.com/v6/latest/';
// Durée de conservation du taux en mémoire (1 heure) pour éviter les appels répétés
const CACHE_MS = 60 * 60 * 1000;
// Taux de secours utilisé uniquement si le réseau est indisponible
const TAUX_SECOURS_EUR_MAD = 10.5;
const DEVISES = ['MAD', 'EUR'];

const cacheMAD = new Map();

// Récupère le taux de conversion d'une devise vers MAD (avec cache et mode hors-ligne)
async function obtenirTauxVersMAD(devise) {
  if (devise === 'MAD') {
    return { valeur: 1, source: 'Conversion identique', dateMiseAJour: null, estime: false };
  }

  const cache = cacheMAD.get(devise);
  if (cache && Date.now() - cache.recuLe < CACHE_MS) return cache;

  // Envoie la requête HTTP avec un délai maximal de 8 secondes
  try {
    const controleur = new AbortController();
    const temporisateur = setTimeout(() => controleur.abort(), 8000);
    let response;
    try {
      response = await fetch(`${URL_TAUX}${devise}`, { signal: controleur.signal });
    } finally {
      clearTimeout(temporisateur);
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const tauxMAD = Number(data?.rates?.MAD);
    if (data?.result !== 'success' || !Number.isFinite(tauxMAD) || tauxMAD <= 0) {
      throw new Error(`Taux ${devise}/MAD invalide`);
    }

    const taux = {
      valeur: tauxMAD,
      source: 'ExchangeRate-API',
      dateMiseAJour: data.time_last_update_utc || null,
      estime: false,
      recuLe: Date.now(),
    };
    cacheMAD.set(devise, taux);
    return taux;
  // Si l'API échoue (pas d'internet, timeout...), on utilise le cache ou un taux estimé
  } catch (_error) {
    if (cache) {
      return { ...cache, source: 'Dernier taux API en cache', estime: true, recuLe: Date.now() };
    }
    if (devise === 'EUR') {
      return {
        valeur: TAUX_SECOURS_EUR_MAD,
        source: 'Taux de secours estimé',
        dateMiseAJour: null,
        estime: true,
        recuLe: Date.now(),
      };
    }
    throw new Error('Taux EUR/MAD indisponible. Vérifiez votre connexion internet.');
  }
}

// Retourne le taux détaillé entre deux devises (MAD ou EUR) et sa source
export async function obtenirTauxChangeDetaille(deviseSource, deviseCible = 'MAD') {
  const source = String(deviseSource || '').toUpperCase();
  const cible = String(deviseCible || '').toUpperCase();
  if (!DEVISES.includes(source) || !DEVISES.includes(cible)) {
    throw new Error('Devises prises en charge : MAD et EUR.');
  }

  if (source === cible) {
    return {
      taux: 1,
      source: 'Conversion identique',
      dateMiseAJour: null,
      estime: false,
    };
  }

  const [tauxSourceMAD, tauxCibleMAD] = await Promise.all([
    obtenirTauxVersMAD(source),
    obtenirTauxVersMAD(cible),
  ]);
  return {
    taux: tauxSourceMAD.valeur / tauxCibleMAD.valeur,
    source: [tauxSourceMAD, tauxCibleMAD].find((taux) => taux.source !== 'Conversion identique')?.source || 'Conversion identique',
    dateMiseAJour: tauxSourceMAD.dateMiseAJour || tauxCibleMAD.dateMiseAJour,
    estime: tauxSourceMAD.estime || tauxCibleMAD.estime,
  };
}

export async function obtenirTauxChange(deviseSource, deviseCible = 'MAD') {
  const detail = await obtenirTauxChangeDetaille(deviseSource, deviseCible);
  return detail.taux;
}

export async function convertirMontant(montant, deviseSource, deviseCible = 'MAD') {
  const valeur = Number(montant);
  if (!Number.isFinite(valeur) || valeur < 0) {
    throw new Error('Le montant à convertir doit être un nombre positif.');
  }

  const detail = await obtenirTauxChangeDetaille(deviseSource, deviseCible);
  return {
    montant: Math.round(valeur * detail.taux * 100) / 100,
    devise: String(deviseCible).toUpperCase(),
    ...detail,
  };
}

export async function convertirEnMAD(montant, deviseSource) {
  const resultat = await convertirMontant(montant, deviseSource, 'MAD');
  return resultat.montant;
}
