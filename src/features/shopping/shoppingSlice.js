import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  articles: [],
  frigo: [],
};

// Un article de courses est valide s'il a un id et un nom non vide
function articleValide(article) {
  return Boolean(article?.id && article.nom?.trim());
}

// Un produit du frigo est valide s'il a un id, un nom et une date de péremption
function produitFrigoValide(produit) {
  return Boolean(
    produit?.id && produit.nom?.trim() && produit.datePeremption
  );
}

const shoppingSlice = createSlice({
  name: 'shopping',
  initialState,
  reducers: {
    // Ajoute un article en haut de la liste partagée
    ajouterArticle: (state, action) => {
      const article = action.payload;
      if (!articleValide(article)) return;

      const existe = state.articles.some((a) => a.id === article.id);
      if (existe) return;

      const quantite = Number(article.quantite);

      state.articles.unshift({
        id: article.id,
        nom: article.nom.trim(),
        quantite: Number.isFinite(quantite) && quantite > 0 ? quantite : 1,
        achete: false,
        ajouteParId: article.ajouteParId ?? null,
        ajouteParNom: article.ajouteParNom || 'Colocataire',
        dateAjout: article.dateAjout,
      });
    },

    // Coche / décoche un article (acheté ou encore à acheter)
    basculerArticle: (state, action) => {
      const article = state.articles.find((a) => a.id === action.payload);
      if (article) {
        article.achete = !article.achete;
      }
    },

    // Supprime l'article dont l'id est passé en paramètre
    supprimerArticle: (state, action) => {
      state.articles = state.articles.filter((a) => a.id !== action.payload);
    },

    // Retire de la liste tous les articles déjà achetés
    viderArticlesAchetes: (state) => {
      state.articles = state.articles.filter((a) => !a.achete);
    },

    // Ajoute un produit dans le frigo
    ajouterProduitFrigo: (state, action) => {
      const produit = action.payload;
      if (!produitFrigoValide(produit)) return;

      const existe = state.frigo.some((p) => p.id === produit.id);
      if (existe) return;

      const quantite = Number(produit.quantite);

      state.frigo.unshift({
        id: produit.id,
        nom: produit.nom.trim(),
        quantite: Number.isFinite(quantite) && quantite > 0 ? quantite : 1,
        datePeremption: produit.datePeremption,
        dateAjout: produit.dateAjout,
      });
    },

    // Supprime un produit du frigo (consommé ou jeté)
    supprimerProduitFrigo: (state, action) => {
      state.frigo = state.frigo.filter((p) => p.id !== action.payload);
    },

    // Restaure les données sauvegardées au démarrage de l'application
    hydraterShopping: (state, action) => {
      if (!action.payload) return;

      const articles = action.payload.articles;
      const frigo = action.payload.frigo;

      state.articles = Array.isArray(articles)
        ? articles.filter(articleValide)
        : [];
      state.frigo = Array.isArray(frigo)
        ? frigo.filter(produitFrigoValide)
        : [];
    },
  },
});

export const {
  ajouterArticle,
  basculerArticle,
  supprimerArticle,
  viderArticlesAchetes,
  ajouterProduitFrigo,
  supprimerProduitFrigo,
  hydraterShopping,
} = shoppingSlice.actions;

export default shoppingSlice.reducer;