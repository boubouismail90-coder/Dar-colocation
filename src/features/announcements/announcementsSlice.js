import { createSlice } from '@reduxjs/toolkit';

const initialState = { annonces: [] };

function estValide(annonce) {
  return Boolean(
    annonce?.id && annonce.titre?.trim() && annonce.message?.trim()
  );
}

const announcementsSlice = createSlice({
  name: 'announcements',
  initialState,
  reducers: {
    ajouterAnnonce: (state, action) => {
      const annonce = action.payload;
      if (!estValide(annonce)) return;
      if (state.annonces.some((item) => item.id === annonce.id)) return;

      state.annonces.unshift({
        id: annonce.id,
        titre: annonce.titre.trim(),
        message: annonce.message.trim(),
        auteurId: annonce.auteurId ?? null,
        auteurNom: annonce.auteurNom?.trim() || 'Colocataire',
        date: annonce.date || new Date().toISOString(),
      });
    },
    supprimerAnnonce: (state, action) => {
      state.annonces = state.annonces.filter(
        (annonce) => annonce.id !== action.payload
      );
    },
    hydraterAnnouncements: (state, action) => {
      const annonces = Array.isArray(action.payload)
        ? action.payload
        : action.payload?.annonces;
      state.annonces = Array.isArray(annonces) ? annonces.filter(estValide) : [];
    },
  },
});

export const { ajouterAnnonce, supprimerAnnonce, hydraterAnnouncements } =
  announcementsSlice.actions;
export default announcementsSlice.reducer;
