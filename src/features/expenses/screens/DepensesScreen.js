import React, { useState } from 'react';
import {
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { supprimerDepense } from '../expensesSlice';
import {
  calculerPartsDepense,
  calculerRemboursements,
  calculerSoldes,
} from '../utils/calculSoldes';
import { trouverCategorie } from '../categories';
import { annulerRappelEcheance } from '../services/rappelsService';
import { colors } from '../../../theme/colors';
import { shadows, spacing } from '../../../theme/spacing';

const LISTE_VIDE = [];

const PERIODES = [
  { id: 'toutes', label: 'Toutes' },
  { id: 'mois', label: 'Ce mois' },
  { id: 'semaine', label: 'Cette semaine' },
];

// Formate un nombre avec deux décimales et la devise (ex : "120,00 MAD")
function formaterMontant(montant, devise = 'MAD') {
  const valeur = Number(montant);
  if (!Number.isFinite(valeur)) return `0,00 ${devise}`;
  return `${valeur.toFixed(2).replace('.', ',')} ${devise}`;
}

// Formate une date ISO en français (ex : "30 déc. 2026")
function formaterDate(dateISO) {
  const date = new Date(dateISO);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Récupère le montant équivalent en MAD d'une dépense
function montantEnMAD(depense) {
  const valeur = Number(depense.montantMAD);
  if (Number.isFinite(valeur) && valeur > 0) return valeur;
  return depense.devise === 'MAD' ? Number(depense.montant) || 0 : 0;
}

export default function DepensesScreen({ navigation }) {
  const dispatch = useDispatch();
  const depenses = useSelector(
    (state) => state.expenses?.depenses ?? LISTE_VIDE
  );
  const groupe = useSelector((state) => state.group?.groupe);
  const membres = useSelector(
    (state) => state.group.groupe?.membres ?? LISTE_VIDE
  );

  // Filtres et confirmation de suppression
  const [recherche, setRecherche] = useState('');
  const [periode, setPeriode] = useState('toutes');
  const [categorieFiltre, setCategorieFiltre] = useState('Toutes');
  const [depenseASupprimer, setDepenseASupprimer] = useState(null);

  // Calcul des soldes et des remboursements simplifiés
  const soldes = calculerSoldes(depenses, membres);
  const remboursements = calculerRemboursements(soldes);

  // Dates de début pour les filtres "Cette semaine" et "Ce mois"
  const debutSemaine = new Date();
  debutSemaine.setHours(0, 0, 0, 0);
  debutSemaine.setDate(debutSemaine.getDate() - ((debutSemaine.getDay() + 6) % 7));
  const debutMois = new Date(debutSemaine.getFullYear(), debutSemaine.getMonth(), 1);

  // Filtrage des dépenses selon la période, la catégorie et la recherche
  const requete = recherche.trim().toLowerCase();
  const depensesFiltrees = depenses.filter((depense) => {
    const date = new Date(depense.date);
    if (periode === 'semaine' && date < debutSemaine) return false;
    if (periode === 'mois' && date < debutMois) return false;
    if (categorieFiltre !== 'Toutes' && depense.categorie !== categorieFiltre) {
      return false;
    }
    if (requete) {
      const texte = `${depense.titre || ''} ${depense.description || ''} ${
        depense.payeurNom || ''
      } ${depense.categorie || ''}`.toLowerCase();
      if (!texte.includes(requete)) return false;
    }
    return true;
  });

  const totalMAD = depensesFiltrees.reduce(
    (somme, depense) => somme + montantEnMAD(depense),
    0
  );

  // Liste des catégories réellement utilisées pour les boutons de filtre
  const categories = [
    'Toutes',
    ...new Set(depenses.map((d) => d.categorie).filter(Boolean)),
  ];

  // Annule le rappel local éventuel puis supprime la dépense de Redux
  const confirmerSuppression = async () => {
    if (depenseASupprimer) {
      await annulerRappelEcheance(depenseASupprimer.rappelNotificationId);
      dispatch(supprimerDepense(depenseASupprimer.id));
    }
    setDepenseASupprimer(null);
  };

  // Affiche une carte de dépense
  const renderDepense = ({ item }) => {
    const categorie = trouverCategorie(item.categorie);
    const titre = item.titre || item.description || 'Dépense';
    const parts = calculerPartsDepense(item, membres);

    return (
      <View style={styles.carteDepense}>
        <View style={[styles.iconeCategorie, { backgroundColor: categorie.fond }]}>
          <Ionicons name={categorie.icone} size={20} color={categorie.teinte} />
        </View>

        <View style={styles.infosDepense}>
          <Text style={styles.titreDepense}>{titre}</Text>
          <Text style={styles.metaDepense}>
            {item.categorie} · {item.payeurNom || 'Colocataire'} ·{' '}
            {formaterDate(item.date)}
          </Text>

          {item.description && item.description !== titre ? (
            <Text style={styles.detailDepense}>{item.description}</Text>
          ) : null}

          {item.articles?.length > 0 ? (
            <Text style={styles.detailDepense}>
              {item.articles
                .map((a) => `${a.nom} (${formaterMontant(a.prix, item.devise)})`)
                .join(' · ')}
            </Text>
          ) : null}

          {item.dateEcheance ? (
            <Text style={styles.echeance}>
              Échéance : {formaterDate(item.dateEcheance)}
            </Text>
          ) : null}

          <Text style={styles.parts}>
            Parts :{' '}
            {parts.length > 0
              ? parts.map((p) => `${p.nom} (${formaterMontant(p.montant)})`).join(', ')
              : 'Aucun participant'}
          </Text>
        </View>

        <View style={styles.colonneDroite}>
          <Text style={styles.montantDepense}>
            {formaterMontant(item.montant, item.devise)}
          </Text>
          {item.devise !== 'MAD' && Number.isFinite(Number(item.montantMAD)) ? (
            <Text style={styles.montantConverti}>
              ≈ {formaterMontant(item.montantMAD)}
              {item.tauxEstime ? ' (est.)' : ''}
            </Text>
          ) : null}

          <View style={styles.actionsLigne}>
            <TouchableOpacity
              accessibilityLabel={`Modifier ${titre}`}
              style={styles.boutonIcone}
              onPress={() => navigation?.navigate('AjouterDepense', { depense: item })}
            >
              <Ionicons name="pencil-outline" size={16} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel={`Supprimer ${titre}`}
              style={styles.boutonIcone}
              onPress={() => setDepenseASupprimer(item)}
            >
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  // En-tête : résumé, soldes, remboursements et filtres
  const enTete = (
    <View>
      {/* En-tête + bouton d'ajout */}
      <View style={styles.entete}>
        <View>
          <Text style={styles.titrePage}>Dépenses</Text>
          <Text style={styles.sousTitre}>
            {groupe?.nom || 'Budget de la colocation'}
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Ajouter une dépense"
          style={styles.boutonAjouter}
          onPress={() => navigation?.navigate('AjouterDepense')}
        >
          <Ionicons name="add" size={22} color={colors.white} />
        </TouchableOpacity>
      </View>

      {/* Carte récapitulative du total */}
      <View style={styles.carteTotal}>
        <Text style={styles.labelTotal}>Total affiché</Text>
        <Text style={styles.valeurTotal}>{formaterMontant(totalMAD)}</Text>
        <Text style={styles.detailTotal}>
          {depensesFiltrees.length} dépense(s)
        </Text>
      </View>

      {/* Soldes de chaque colocataire */}
      {soldes.length > 0 ? (
        <View style={styles.carteSection}>
          <Text style={styles.titreSection}>Soldes du groupe</Text>
          {soldes.map((membre) => {
            const positif = membre.solde > 0.009;
            const negatif = membre.solde < -0.009;
            const couleur = positif
              ? colors.success
              : negatif
                ? colors.warning
                : colors.textMuted;
            const statut = positif ? 'À recevoir' : negatif ? 'À payer' : 'À jour';

            return (
              <View key={String(membre.id)} style={styles.ligneSolde}>
                <View style={styles.flex}>
                  <Text style={styles.nomMembre}>{membre.nom}</Text>
                  <Text style={styles.detailSolde}>
                    Payé {formaterMontant(membre.totalPaye)} · Part{' '}
                    {formaterMontant(membre.part)}
                  </Text>
                </View>
                <View style={styles.aligneDroite}>
                  <Text style={[styles.statutSolde, { color: couleur }]}>
                    {statut}
                  </Text>
                  <Text style={[styles.montantSolde, { color: couleur }]}>
                    {formaterMontant(Math.abs(membre.solde))}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Remboursements recommandés */}
      {remboursements.length > 0 ? (
        <View style={styles.carteSection}>
          <Text style={styles.titreSection}>Qui rembourse qui ?</Text>
          {remboursements.map((item, index) => (
            <View
              key={`${item.de.id}-${item.vers.id}-${index}`}
              style={styles.ligneRemboursement}
            >
              <Text style={styles.texteRemboursement}>
                {item.de.nom} → {item.vers.nom}
              </Text>
              <Text style={styles.montantRemboursement}>
                {formaterMontant(item.montant)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Recherche et filtres */}
      {depenses.length > 0 ? (
        <View style={styles.zoneFiltres}>
          <Text style={styles.titreSection}>Historique</Text>

          <View style={styles.champRecherche}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              style={styles.inputRecherche}
              placeholder="Rechercher une dépense..."
              placeholderTextColor={colors.textMuted}
              value={recherche}
              onChangeText={setRecherche}
            />
          </View>

          <View style={styles.rangeeChips}>
            {PERIODES.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={[styles.chip, periode === option.id && styles.chipActif]}
                onPress={() => setPeriode(option.id)}
              >
                <Text
                  style={[
                    styles.texteChip,
                    periode === option.id && styles.texteChipActif,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {categories.length > 2 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.rangeeChips}
            >
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, categorieFiltre === cat && styles.chipActif]}
                  onPress={() => setCategorieFiltre(cat)}
                >
                  <Text
                    style={[
                      styles.texteChip,
                      categorieFiltre === cat && styles.texteChipActif,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={depensesFiltrees}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderDepense}
        ListHeaderComponent={enTete}
        contentContainerStyle={styles.contenu}
        ListEmptyComponent={
          <View style={styles.vide}>
            <Ionicons name="wallet-outline" size={40} color={colors.textMuted} />
            <Text style={styles.texteVide}>
              {depenses.length === 0
                ? 'Aucune dépense enregistrée pour le moment.'
                : 'Aucune dépense ne correspond aux filtres.'}
            </Text>
          </View>
        }
      />

      {/* Modale de confirmation de suppression (fonctionne sur mobile et web) */}
      <Modal
        visible={Boolean(depenseASupprimer)}
        transparent
        animationType="fade"
        onRequestClose={() => setDepenseASupprimer(null)}
      >
        <View style={styles.fondModale}>
          <View style={styles.modale}>
            <Text style={styles.titreModale}>Supprimer la dépense ?</Text>
            <Text style={styles.texteModale}>
              « {depenseASupprimer?.titre || 'Dépense'} » sera retirée du groupe.
            </Text>
            <View style={styles.actionsModale}>
              <TouchableOpacity
                style={styles.boutonAnnuler}
                onPress={() => setDepenseASupprimer(null)}
              >
                <Text style={styles.texteAnnuler}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.boutonSupprimer}
                onPress={confirmerSuppression}
              >
                <Text style={styles.texteSupprimer}>Supprimer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  contenu: { padding: spacing.md, paddingBottom: spacing.xl },
  flex: { flex: 1 },
  aligneDroite: { alignItems: 'flex-end' },

  entete: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  titrePage: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  sousTitre: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  boutonAjouter: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.button,
  },

  carteTotal: {
    backgroundColor: colors.primary,
    borderRadius: spacing.radiusLg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.button,
  },
  labelTotal: { fontSize: 12, fontWeight: '600', color: colors.primaryLight, textTransform: 'uppercase', letterSpacing: 0.8 },
  valeurTotal: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.white,
    marginVertical: spacing.xs,
    letterSpacing: -0.5,
  },
  detailTotal: { fontSize: 12, color: colors.primaryLight },

  carteSection: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radiusLg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  titreSection: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },

  ligneSolde: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  nomMembre: { fontSize: 14, fontWeight: '600', color: colors.text },
  detailSolde: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  statutSolde: { fontSize: 11, fontWeight: '600' },
  montantSolde: { fontSize: 14, fontWeight: 'bold' },

  ligneRemboursement: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  texteRemboursement: { fontSize: 14, color: colors.text },
  montantRemboursement: { fontSize: 14, fontWeight: 'bold', color: colors.primary },

  zoneFiltres: { marginBottom: spacing.sm },
  champRecherche: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusSm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  inputRecherche: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontSize: 14,
    color: colors.text,
  },
  rangeeChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusFull,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  chipActif: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  texteChip: { fontSize: 13, color: colors.textMuted },
  texteChipActif: { color: colors.white, fontWeight: '600' },

  carteDepense: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusMd,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.card,
  },
  iconeCategorie: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infosDepense: { flex: 1 },
  titreDepense: { fontSize: 15, fontWeight: '700', color: colors.text },
  metaDepense: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  detailDepense: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  echeance: { fontSize: 12, color: colors.warning, marginTop: 2 },
  parts: { fontSize: 11, color: colors.textMuted, marginTop: spacing.xs },

  colonneDroite: { alignItems: 'flex-end', justifyContent: 'space-between' },
  montantDepense: { fontSize: 14, fontWeight: 'bold', color: colors.text },
  montantConverti: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  actionsLigne: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
  boutonIcone: {
    padding: spacing.xs,
    borderRadius: spacing.radiusSm,
    backgroundColor: colors.background,
  },

  vide: { alignItems: 'center', paddingVertical: spacing.xl },
  texteVide: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },

  fondModale: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modale: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radiusLg,
    padding: spacing.lg,
    ...shadows.card,
  },
  titreModale: { fontSize: 17, fontWeight: 'bold', color: colors.text },
  texteModale: { fontSize: 14, color: colors.textMuted, marginVertical: spacing.md },
  actionsModale: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  boutonAnnuler: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: spacing.radiusSm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  texteAnnuler: { color: colors.text, fontWeight: '600' },
  boutonSupprimer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: spacing.radiusSm,
    backgroundColor: colors.danger,
  },
  texteSupprimer: { color: colors.white, fontWeight: '600' },
});
