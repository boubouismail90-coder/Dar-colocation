import {
  connecter,
  deconnecter,
  inscrire,
  normaliserEmail,
} from '../features/auth/authSlice';
import { hydraterGroup } from '../features/group/groupSlice';
import { hydraterChores } from '../features/chores/choresSlice';
import { hydraterAnnouncements } from '../features/announcements/announcementsSlice';
import { hydraterShopping } from '../features/shopping/shoppingSlice';
import { hydraterExpenses } from '../features/expenses/expensesSlice';
import {
  chargerDonneesUtilisateur,
  sauvegarderSlice,
  sauvegarderDonneesUtilisateur,
  existeDonneesUtilisateur,
} from './storage';

async function sauvegarderSessionCourante(getState) {
  const state = getState();
  const utilisateurId = state.auth.utilisateur?.id;
  if (utilisateurId === null || utilisateurId === undefined) return;

  const resultats = await Promise.all([
    sauvegarderDonneesUtilisateur(utilisateurId, 'group', state.group),
    sauvegarderDonneesUtilisateur(utilisateurId, 'chores', state.chores),
    sauvegarderDonneesUtilisateur(
      utilisateurId,
      'announcements',
      state.announcements
    ),
    sauvegarderDonneesUtilisateur(utilisateurId, 'shopping', state.shopping),
    sauvegarderDonneesUtilisateur(utilisateurId, 'expenses', state.expenses),
  ]);
  if (resultats.some((reussi) => !reussi)) {
    throw new Error('Les données du compte courant n’ont pas pu être sauvegardées.');
  }
}

function viderDonneesEnMemoire(dispatch) {
  dispatch(hydraterGroup({ groupe: null }));
  dispatch(hydraterChores([]));
  dispatch(hydraterAnnouncements([]));
  dispatch(hydraterShopping({ articles: [], frigo: [] }));
  dispatch(hydraterExpenses({ depenses: [] }));
}

export function ouvrirSession(utilisateur) {
  return async (dispatch, getState) => {
    if (!utilisateur?.id) {
      throw new Error('Le compte ne contient pas d’identifiant valide.');
    }

    if (getState().auth.utilisateur?.id === utilisateur.id) return;

    await sauvegarderSessionCourante(getState);
    dispatch(deconnecter());
    viderDonneesEnMemoire(dispatch);

    let groupeSauvegarde;
    let choresSauvegarde;
    let annoncesSauvegardees;
    let shoppingSauvegarde;
    let expensesSauvegardees;
    try {
      [
        groupeSauvegarde,
        choresSauvegarde,
        annoncesSauvegardees,
        shoppingSauvegarde,
        expensesSauvegardees,
      ] = await Promise.all([
        chargerDonneesUtilisateur(utilisateur.id, 'group'),
        chargerDonneesUtilisateur(utilisateur.id, 'chores'),
        chargerDonneesUtilisateur(utilisateur.id, 'announcements'),
        chargerDonneesUtilisateur(utilisateur.id, 'shopping'),
        chargerDonneesUtilisateur(utilisateur.id, 'expenses'),
      ]);
    } catch (_erreur) {
      throw new Error('Impossible de charger les données de ce compte. Réessayez.');
    }

    dispatch(hydraterGroup(groupeSauvegarde ?? { groupe: null }));
    dispatch(hydraterChores(choresSauvegarde ?? []));
    dispatch(hydraterAnnouncements(annoncesSauvegardees ?? []));
    dispatch(hydraterShopping(shoppingSauvegarde ?? { articles: [], frigo: [] }));
    dispatch(hydraterExpenses(expensesSauvegardees ?? { depenses: [] }));
    dispatch(connecter(utilisateur));
  };
}

export function creerCompteAvecSession(utilisateur) {
  return async (dispatch, getState) => {
    const email = normaliserEmail(utilisateur?.email);
    if (!email || !utilisateur?.id) {
      throw new Error('Les informations du compte sont incomplètes.');
    }

    const auth = getState().auth;
    if (auth.utilisateurs.some((compte) => normaliserEmail(compte.email) === email)) {
      throw new Error('Un compte existe déjà avec cet email.');
    }
    if (auth.utilisateurs.some((compte) => compte.id === utilisateur.id)) {
      throw new Error('Un compte utilise déjà cet identifiant. Réessayez l’inscription.');
    }

    const clesUtilisateurDejaExistantes = await Promise.all([
      existeDonneesUtilisateur(utilisateur.id, 'group'),
      existeDonneesUtilisateur(utilisateur.id, 'chores'),
      existeDonneesUtilisateur(utilisateur.id, 'announcements'),
      existeDonneesUtilisateur(utilisateur.id, 'shopping'),
      existeDonneesUtilisateur(utilisateur.id, 'expenses'),
    ]);
    if (clesUtilisateurDejaExistantes.some(Boolean)) {
      throw new Error('Cet identifiant possède déjà des données; le compte n’a pas été créé.');
    }

    await sauvegarderSessionCourante(getState);
    dispatch(deconnecter());
    viderDonneesEnMemoire(dispatch);
    dispatch(inscrire({ ...utilisateur, email }));

    if (getState().auth.utilisateur?.id !== utilisateur.id) {
      throw new Error('Le compte n’a pas pu être ajouté au registre local.');
    }

    const registreSauvegarde = await sauvegarderSlice('auth', getState().auth);
    if (!registreSauvegarde) {
      throw new Error('Le compte a été créé, mais n’a pas pu être enregistré dans la base locale.');
    }
  };
}

export function terminerSession() {
  return async (dispatch, getState) => {
    await sauvegarderSessionCourante(getState);
    dispatch(deconnecter());
    viderDonneesEnMemoire(dispatch);
    const registreSauvegarde = await sauvegarderSlice('auth', getState().auth);
    if (!registreSauvegarde) {
      throw new Error('La liste des comptes n’a pas pu être sauvegardée dans la base locale.');
    }
  };
}
