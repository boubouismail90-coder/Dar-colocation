import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  annonces: [],
};

// Une annonce est valide si elle a un id, un titre et un message non vides
function estValide(annonce) {
  return Boolean(
    annonce?.id && annonce.titre?.trim() && annonce.message?.trim()
  );
}

const announcementsSlice = createSlice({
  name: 'announcements',
  initialState,
  reducers: {
    // Ajoute une annonce en haut du fil (la plus récente en premier)
    ajouterAnnonce: (state, action) => {
      const annonce = action.payload;
      if (!estValide(annonce)) return;

      const existe = state.annonces.some((a) => a.id === annonce.id);
      if (existe) return;

      state.annonces.unshift({
        id: annonce.id,
        titre: annonce.titre.trim(),
        message: annonce.message.trim(),
        auteurId: annonce.auteurId ?? null,
        auteurNom: annonce.auteurNom || 'Colocataire',
        date: annonce.date, // date ISO créée dans l'écran d'ajout
      });
    },

    // Supprime l'annonce dont l'id est passé en paramètre
    supprimerAnnonce: (state, action) => {
      state.annonces = state.annonces.filter((a) => a.id !== action.payload);
    },

    // Restaure les annonces sauvegardées au démarrage de l'application
    hydraterAnnouncements: (state, action) => {
      const annonces = action.payload?.annonces;
      state.annonces = Array.isArray(annonces)
        ? annonces.filter(estValide)
        : [];
    },
  },
});

export const { ajouterAnnonce, supprimerAnnonce, hydraterAnnouncements } =
  announcementsSlice.actions;

export default announcementsSlice.reducer;
