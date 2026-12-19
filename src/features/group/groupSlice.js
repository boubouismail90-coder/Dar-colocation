import { createSlice } from '@reduxjs/toolkit';

// État initial exigé pour state.group : { groupe }
const initialState = {
  groupe: null, // { id, nom, membres: [{ id, nom }] }
  erreur: null,
};

const groupSlice = createSlice({
  name: 'group',
  initialState,
  reducers: {
    // Crée une nouvelle colocation avec le nom choisi et éventuellement l'utilisateur créateur
    creerGroupe(state, action) {
      const { nom, createurNom } = action.payload;
      const nomNettoye = nom ? nom.trim() : '';

      if (!nomNettoye) {
        state.erreur = 'Le nom de la colocation est obligatoire.';
        return;
      }

      const membresInitiaux = createurNom
        ? [{ id: Date.now().toString(), nom: createurNom.trim() }]
        : [];

      state.groupe = {
        id: Date.now().toString(),
        nom: nomNettoye,
        membres: membresInitiaux,
      };
      state.erreur = null;
    },

    // Ajoute un colocataire par son nom
    ajouterMembre(state, action) {
      if (!state.groupe) {
        state.erreur = 'Crée d’abord une colocation.';
        return;
      }

      const nomNettoye = action.payload ? action.payload.trim() : '';
      if (!nomNettoye) {
        state.erreur = 'Le nom du colocataire ne peut pas être vide.';
        return;
      }

      const nouveauMembre = {
        id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        nom: nomNettoye,
      };

      state.groupe.membres.push(nouveauMembre);
      state.erreur = null;
    },

    // Supprime un colocataire via son id
    supprimerMembre(state, action) {
      if (!state.groupe) {
        return;
      }
      const idASupprimer = action.payload;
      state.groupe.membres = state.groupe.membres.filter(
        (membre) => membre.id !== idASupprimer
      );
      state.erreur = null;
    },

    // Recharge l'état depuis AsyncStorage au démarrage
    hydraterGroup(state, action) {
      if (!action.payload) {
        return;
      }
      state.groupe = action.payload.groupe ?? null;
      state.erreur = null;
    },

    effacerErreurGroup(state) {
      state.erreur = null;
    },
  },
});

export const {
  creerGroupe,
  ajouterMembre,
  supprimerMembre,
  hydraterGroup,
  effacerErreurGroup,
} = groupSlice.actions;

export default groupSlice.reducer;