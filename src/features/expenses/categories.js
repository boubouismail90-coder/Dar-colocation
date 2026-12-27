export const CATEGORIES = [
  { nom: 'Nourriture', icone: 'fast-food-outline', teinte: '#D97706', fond: '#FEF3C7' },
  { nom: 'Électricité', icone: 'flash-outline', teinte: '#CA8A04', fond: '#FEF9C3' },
  { nom: 'Internet', icone: 'wifi-outline', teinte: '#2563EB', fond: '#E4EEFF' },
  { nom: 'Loyer', icone: 'home-outline', teinte: '#4F46E5', fond: '#EEF2FF' },
  { nom: 'Nettoyage', icone: 'sparkles-outline', teinte: '#0F766E', fond: '#CCFBF1' },
  { nom: 'Transport', icone: 'car-outline', teinte: '#0891B2', fond: '#CFFAFE' },
  { nom: 'Autre', icone: 'pricetag-outline', teinte: '#64748B', fond: '#F1F5F9' },
];

// Anciennes catégories encore présentes dans les dépenses déjà enregistrées.
const ANCIENNES_CATEGORIES = {
  Courses: { icone: 'cart-outline', teinte: '#D97706', fond: '#FEF3C7' },
  Factures: { icone: 'receipt-outline', teinte: '#2563EB', fond: '#E4EEFF' },
  Logement: { icone: 'home-outline', teinte: '#4F46E5', fond: '#EEF2FF' },
};

export function trouverCategorie(nom) {
  const propre = String(nom || '').trim();
  const connue = CATEGORIES.find((categorie) => categorie.nom === propre);
  if (connue) return connue;
  const ancienne = ANCIENNES_CATEGORIES[propre];
  if (ancienne) return { nom: propre, ...ancienne };
  return { nom: propre || 'Autre', ...CATEGORIES[CATEGORIES.length - 1] };
}
