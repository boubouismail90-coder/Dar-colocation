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
  useWindowDimensions,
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
import { retirerRappelGroupe } from '../../../services/notificationsApi';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { shadows } from '../../../theme/shadows';
import { typography } from '../../../theme/typography';

const MEMBRES_VIDES = [];
const DEPENSES_VIDES = [];

const PERIODES = [
  { id: 'semaine', label: 'Cette semaine' },
  { id: 'mois', label: 'Ce mois' },
  { id: 'toutes', label: 'Toutes les dépenses' },
];

const formatMontant = (montant, devise = 'MAD') => {
  const valeur = Number(montant);
  if (!Number.isFinite(valeur)) return `0 ${devise}`;

  return `${new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valeur)} ${devise}`;
};

const formatDate = (dateISO) => {
  const date = new Date(dateISO);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const montantEnMAD = (depense) => {
  const montantMAD = Number(depense.montantMAD);
  if (Number.isFinite(montantMAD) && montantMAD > 0) return montantMAD;
  return depense.devise === 'MAD' ? Number(depense.montant) || 0 : 0;
};

export default function DepensesScreen({ navigation }) {
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const estDesktop = width >= spacing.desktopBreakpoint;
  const [recherche, setRecherche] = useState('');
  const [periode, setPeriode] = useState('toutes');
  const [categorieFiltre, setCategorieFiltre] = useState('Toutes');
  const [depenseASupprimer, setDepenseASupprimer] = useState(null);

  const depenses = useSelector(
    (state) => state.expenses?.depenses ?? DEPENSES_VIDES
  );
  const groupe = useSelector((state) => state.group?.groupe);
  const authToken = useSelector((state) => state.auth.token);
  const membres = useSelector(
    (state) => state.group.groupe?.membres ?? MEMBRES_VIDES
  );

  const soldes = calculerSoldes(depenses, membres);
  const remboursements = calculerRemboursements(soldes);
  const resteAPayer = soldes
    .filter((membre) => membre.solde < -0.009)
    .reduce((somme, membre) => somme + Math.abs(membre.solde), 0);

  const debutSemaine = new Date();
  debutSemaine.setHours(0, 0, 0, 0);
  debutSemaine.setDate(debutSemaine.getDate() - ((debutSemaine.getDay() + 6) % 7));
  const debutMois = new Date(debutSemaine.getFullYear(), debutSemaine.getMonth(), 1);

  const requete = recherche.trim().toLowerCase();
  const filtrees = depenses.filter((depense) => {
    const date = new Date(depense.date);
    if (periode === 'semaine' && !(date >= debutSemaine)) return false;
    if (periode === 'mois' && !(date >= debutMois)) return false;
    if (categorieFiltre !== 'Toutes' && depense.categorie !== categorieFiltre) {
      return false;
    }
    if (requete) {
      const cible = `${depense.titre || ''} ${depense.description || ''} ${
        depense.payeurNom || ''
      } ${depense.categorie || ''}`.toLowerCase();
      if (!cible.includes(requete)) return false;
    }
    return true;
  });

  const filtresActifs =
    periode !== 'toutes' || categorieFiltre !== 'Toutes' || requete.length > 0;
  const reinitialiserFiltres = () => {
    setRecherche('');
    setPeriode('toutes');
    setCategorieFiltre('Toutes');
  };

  const total = filtrees.reduce((somme, depense) => somme + montantEnMAD(depense), 0);
  const categoriesPresentes = [...new Set(depenses.map((d) => d.categorie).filter(Boolean))];
  const categoriesFiltre = ['Toutes', ...categoriesPresentes];

  const confirmerSuppression = async () => {
    if (depenseASupprimer) {
      await annulerRappelEcheance(depenseASupprimer.rappelNotificationId);
      if (authToken) {
        await retirerRappelGroupe(authToken, depenseASupprimer.id).catch((error) => {
          console.warn('Suppression du rappel distant impossible :', error.message);
        });
      }
      dispatch(supprimerDepense(depenseASupprimer.id));
    }
    setDepenseASupprimer(null);
  };

  const renderDepense = ({ item }) => {
    const categorie = trouverCategorie(item.categorie);
    const nom = item.titre || item.description || 'Dépense';
    const partsParticipants = calculerPartsDepense(item, membres);
    return (
      <View style={styles.depenseCard}>
        <View style={[styles.categoryIcon, { backgroundColor: categorie.fond }]}>
          <Ionicons name={categorie.icone} size={20} color={categorie.teinte} />
        </View>
        <View style={styles.depenseDetails}>
          <Text style={styles.depenseTitle} numberOfLines={1}>
            {nom}
          </Text>
          {item.description && item.description !== item.titre ? (
            <Text style={styles.depenseDescription} numberOfLines={1}>
              {item.description}
            </Text>
          ) : null}
          {item.articles?.length ? (
            <Text style={styles.depenseDescription} numberOfLines={1}>
              {item.articles
                .map((article) => `${article.nom} (${formatMontant(article.prix, item.devise)})`)
                .join(' · ')}
            </Text>
          ) : null}
          <Text style={styles.depenseMeta} numberOfLines={1}>
            {item.categorie} · {item.payeurNom || 'Colocataire'} ·{' '}
            {formatDate(item.date || item.dateISO)}
          </Text>
          {item.dateEcheance ? (
            <Text style={styles.participantMeta}>
              Échéance : {formatDate(item.dateEcheance)}
            </Text>
          ) : null}
          <Text style={styles.participantMeta}>
            Parts ({partsParticipants.length}) : {partsParticipants.length
              ? partsParticipants.map((part) => `${part.nom} (${formatMontant(part.montant)})`).join(', ')
              : 'Aucun participant'}
          </Text>
        </View>
        <View style={styles.amountColumn}>
          <Text style={styles.depenseAmount}>{formatMontant(item.montant, item.devise)}</Text>
          {item.devise !== 'MAD' && Number.isFinite(Number(item.montantMAD)) ? (
            <Text style={styles.convertedAmount}>
              {item.tauxEstime
                ? `Estimation : ${formatMontant(item.montantMAD)}`
                : `≈ ${formatMontant(item.montantMAD)} partagé`}
            </Text>
          ) : null}
          <View style={styles.depenseActions}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Modifier ${nom}`}
              style={[styles.rowAction, styles.editButton]}
              onPress={() => navigation?.navigate('AjouterDepense', { depense: item })}
              hitSlop={spacing.xs}
            >
              <Ionicons name="pencil-outline" size={15} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Supprimer ${nom}`}
              style={[styles.rowAction, styles.deleteButton]}
              onPress={() => setDepenseASupprimer(item)}
              hitSlop={spacing.xs}
            >
              <Ionicons name="trash-outline" size={15} color={colors.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        estDesktop ? styles.containerDesktop : styles.containerMobile,
      ]}
    >
      <FlatList
        data={filtrees}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderDepense}
        contentContainerStyle={[
          styles.listContent,
          estDesktop ? styles.listContentDesktop : styles.listContentMobile,
        ]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <View style={styles.pageHeader}>
              <View style={styles.pageHeaderCopy}>
                <Text style={styles.eyebrow}>BUDGET PARTAGÉ</Text>
                <Text style={styles.title}>Dépenses</Text>
                <Text style={styles.subtitle}>
                  {groupe?.nom ? `Colocation ${groupe.nom}` : 'Les dépenses de la colocation'}
                </Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Ajouter une dépense"
                style={[styles.addButton, !estDesktop && styles.addButtonIconOnly]}
                onPress={() => navigation?.navigate('AjouterDepense')}
              >
                <Ionicons name="add" size={19} color={colors.white} />
                {estDesktop ? (
                  <Text style={styles.addButtonText}>Ajouter une dépense</Text>
                ) : null}
              </TouchableOpacity>
            </View>

            <View style={styles.statsRow}>
              <View
                style={[
                  styles.statPrimary,
                  estDesktop ? styles.statPrimaryDesktop : styles.statPrimaryMobile,
                ]}
              >
                <View pointerEvents="none" style={styles.statOrb} />
                <View pointerEvents="none" style={styles.statOrbSmall} />
                <View style={styles.statTop}>
                  <View style={styles.statIconPrimary}>
                    <Ionicons name="wallet-outline" size={18} color={colors.white} />
                  </View>
                  <Text style={styles.statLabelPrimary}>Total des dépenses</Text>
                </View>
                <Text
                  style={[
                    styles.statValuePrimary,
                    !estDesktop && styles.statValuePrimaryMobile,
                  ]}
                >
                  {formatMontant(total)}
                </Text>
                <Text style={styles.statHintPrimary}>
                  {filtrees.length} dépense{filtrees.length > 1 ? 's' : ''} enregistrée
                  {filtrees.length > 1 ? 's' : ''}
                </Text>
              </View>

              <View style={[styles.statCard, estDesktop ? styles.statCardDesktop : styles.statCardMobile]}>
                <View style={styles.statTop}>
                  <View style={styles.statIcon}>
                    <Ionicons name="receipt-outline" size={18} color={colors.primary} />
                  </View>
                  <Text style={styles.statLabel} numberOfLines={2}>
                    Nombre de dépenses
                  </Text>
                </View>
                <Text style={styles.statValue}>{filtrees.length}</Text>
                <Text style={styles.statHint} numberOfLines={1}>
                  {filtresActifs ? 'Selon les filtres' : 'Dans l’historique'}
                </Text>
              </View>
            </View>

            {soldes.length > 0 || remboursements.length > 0 ? (
              <View style={[styles.columns, estDesktop && styles.columnsRow]}>
                {soldes.length > 0 ? (
                  <View style={[styles.balanceCard, estDesktop && styles.columnCard]}>
                    <View style={styles.balanceHeading}>
                      <View style={styles.balanceIcon}>
                        <Ionicons name="git-compare-outline" size={18} color={colors.primary} />
                      </View>
                      <View style={styles.balanceHeadingCopy}>
                        <Text style={styles.balanceTitle}>Soldes du groupe</Text>
                        <Text style={styles.balanceSubtitle}>
                          Part et montant payé sur toutes les dépenses
                        </Text>
                      </View>
                    </View>
                    {soldes.map((item) => {
                      const positif = item.solde > 0.009;
                      const negatif = item.solde < -0.009;
                      const statut = positif ? 'À recevoir' : negatif ? 'À payer' : 'À jour';
                      const couleur = positif
                        ? colors.success
                        : negatif
                          ? colors.warning
                          : colors.textMuted;
                      return (
                        <View key={String(item.id)} style={styles.balanceRow}>
                          <View style={styles.balanceMember}>
                            <View style={styles.balanceAvatar}>
                              <Text style={styles.balanceInitial}>
                                {(item.nom || '?').trim().charAt(0).toUpperCase()}
                              </Text>
                            </View>
                            <View style={styles.balanceMemberCopy}>
                              <Text style={styles.balanceName} numberOfLines={1}>
                                {item.nom}
                              </Text>
                              <Text style={styles.balanceDetail} numberOfLines={1}>
                                Payé {formatMontant(item.totalPaye)} · Part{' '}
                                {formatMontant(item.part)}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.balanceValue}>
                            <View
                              style={[
                                styles.statusPill,
                                {
                                  backgroundColor: positif
                                    ? colors.successSoft
                                    : negatif
                                      ? colors.warningSoft
                                      : colors.surfaceAlt,
                                },
                              ]}
                            >
                              <Text style={[styles.statusPillText, { color: couleur }]}>
                                {statut}
                              </Text>
                            </View>
                            <Text style={[styles.balanceAmount, { color: couleur }]}>
                              {formatMontant(Math.abs(item.solde))}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                    {resteAPayer > 0.009 ? (
                      <View style={styles.resteRow}>
                        <Text style={styles.resteLabel}>Montant restant à payer</Text>
                        <Text style={styles.resteValue}>{formatMontant(resteAPayer)}</Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                {remboursements.length > 0 ? (
                  <View style={[styles.settlementCard, estDesktop && styles.columnCard]}>
                    <View style={styles.balanceHeading}>
                      <View style={styles.balanceIcon}>
                        <Ionicons name="swap-horizontal-outline" size={18} color={colors.primary} />
                      </View>
                      <View style={styles.balanceHeadingCopy}>
                        <Text style={styles.balanceTitle}>Qui rembourse qui ?</Text>
                        <Text style={styles.balanceSubtitle}>
                          Dettes entre colocataires à régler
                        </Text>
                      </View>
                    </View>
                    {remboursements.map((item, index) => (
                      <View key={`${item.de.id}-${item.vers.id}-${index}`} style={styles.settlementRow}>
                        <View style={styles.settlementPeople}>
                          <Text style={styles.settlementName} numberOfLines={1}>
                            {item.de.nom}
                          </Text>
                          <View style={styles.settlementArrow}>
                            <Ionicons name="arrow-forward" size={13} color={colors.primary} />
                          </View>
                          <Text style={styles.settlementName} numberOfLines={1}>
                            {item.vers.nom}
                          </Text>
                        </View>
                        <Text style={styles.settlementAmount}>
                          {formatMontant(item.montant)}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}

            {depenses.length > 0 ? (
              <>
                <View style={styles.historyHeader}>
                  <Text style={styles.sectionTitle}>Historique des dépenses</Text>
                  <View style={styles.historyCount}>
                    <Text style={styles.historyCountText}>{filtrees.length}</Text>
                  </View>
                </View>

                <View style={styles.searchBox}>
                  <Ionicons name="search-outline" size={17} color={colors.textMuted} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Rechercher une dépense…"
                    placeholderTextColor={colors.textMuted}
                    value={recherche}
                    onChangeText={setRecherche}
                    returnKeyType="search"
                  />
                  {recherche ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Effacer la recherche"
                      onPress={() => setRecherche('')}
                      hitSlop={8}
                    >
                      <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                  ) : null}
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.filtersScroll}
                  contentContainerStyle={styles.filtersRow}
                >
                  {PERIODES.map((option) => {
                    const active = periode === option.id;
                    return (
                      <TouchableOpacity
                        key={option.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setPeriode(option.id)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {categoriesPresentes.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.filtersScroll}
                    contentContainerStyle={styles.filtersRow}
                  >
                    {categoriesFiltre.map((nom) => {
                      const active = categorieFiltre === nom;
                      const couleur =
                        nom === 'Toutes' ? null : trouverCategorie(nom).teinte;
                      return (
                        <TouchableOpacity
                          key={nom}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => setCategorieFiltre(nom)}
                        >
                          {couleur && !active ? (
                            <View style={[styles.chipDot, { backgroundColor: couleur }]} />
                          ) : null}
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {nom}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                ) : null}
              </>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          depenses.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="receipt-outline" size={24} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Commencez à suivre les dépenses du groupe</Text>
              <Text style={styles.emptyCopy}>
                Ajoute une dépense pour commencer à suivre les comptes de la colocation.
              </Text>
              <TouchableOpacity
                style={styles.emptyAction}
                onPress={() => navigation?.navigate('AjouterDepense')}
                accessibilityRole="button"
              >
                <Text style={styles.emptyActionText}>Ajouter une dépense</Text>
                <Ionicons name="arrow-forward" size={15} color={colors.white} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="search-outline" size={24} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Aucune dépense ne correspond</Text>
              <Text style={styles.emptyCopy}>
                Essaie une autre période, une autre catégorie ou une autre recherche.
              </Text>
              <TouchableOpacity
                style={styles.emptyAction}
                onPress={reinitialiserFiltres}
                accessibilityRole="button"
              >
                <Text style={styles.emptyActionText}>Réinitialiser les filtres</Text>
              </TouchableOpacity>
            </View>
          )
        }
      />

      <Modal
        transparent
        visible={Boolean(depenseASupprimer)}
        animationType="fade"
        onRequestClose={() => setDepenseASupprimer(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons name="trash-outline" size={22} color={colors.danger} />
            </View>
            <Text style={styles.modalTitle}>Supprimer la dépense</Text>
            <Text style={styles.modalCopy}>
              Supprimer « {depenseASupprimer?.titre || depenseASupprimer?.description} » ?
              Cette action est définitive.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.modalCancel}
                onPress={() => setDepenseASupprimer(null)}
              >
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Confirmer la suppression"
                style={styles.modalConfirm}
                onPress={confirmerSuppression}
              >
                <Text style={styles.modalConfirmText}>Supprimer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FC',
    width: '100%',
    maxWidth: spacing.screenMax,
    alignSelf: 'center',
  },
  containerMobile: { paddingHorizontal: 20 },
  containerDesktop: { paddingHorizontal: 28 },
  listContent: { flexGrow: 1 },
  listContentMobile: { paddingTop: 12, paddingBottom: spacing.tabBarSpace },
  listContentDesktop: { paddingTop: 24, paddingBottom: 24 },
  pageHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  pageHeaderCopy: { flex: 1, marginRight: 12 },
  eyebrow: { ...typography.kicker, color: colors.primary, marginBottom: 6 },
  title: { ...typography.display, color: colors.text },
  subtitle: { color: colors.textMuted, fontSize: 14, marginTop: 4 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 16,
    backgroundColor: colors.primary,
    borderRadius: 14,
    ...shadows.hero,
  },
  addButtonIconOnly: { width: 44, paddingHorizontal: 0 },
  addButtonText: { color: colors.white, fontSize: 13.5, fontWeight: '700' },

  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 14 },
  statPrimary: {
    position: 'relative',
    backgroundColor: colors.primary,
    borderRadius: 22,
    padding: 18,
    overflow: 'hidden',
    justifyContent: 'space-between',
    ...shadows.hero,
  },
  statPrimaryDesktop: { flex: 1.6, minHeight: 148, padding: 24 },
  statPrimaryMobile: { flex: 1.4, minWidth: 0, padding: 16 },
  statOrb: {
    position: 'absolute',
    top: -70,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#4C86F5',
    opacity: 0.55,
  },
  statOrbSmall: {
    position: 'absolute',
    bottom: -70,
    right: 80,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#1D4ED8',
    opacity: 0.45,
  },
  statTop: { flexDirection: 'row', alignItems: 'center' },
  statIconPrimary: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  statLabelPrimary: {
    color: '#DBEAFE',
    fontSize: 12.5,
    fontWeight: '600',
    marginLeft: 10,
    flexShrink: 1,
  },
  statValuePrimary: {
    color: colors.white,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.6,
    marginTop: 12,
  },
  statValuePrimaryMobile: { fontSize: 23, lineHeight: 29, marginTop: 10 },
  statHintPrimary: { color: '#BFDBFE', fontSize: 12, marginTop: 3 },
  statCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EEF2FA',
    justifyContent: 'space-between',
    ...shadows.card,
  },
  statCardDesktop: { flex: 1, padding: 24 },
  statCardMobile: { flex: 1, minWidth: 118 },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E4EEFF',
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 12.5,
    fontWeight: '600',
    marginLeft: 9,
    flexShrink: 1,
  },
  statValue: {
    color: colors.text,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.6,
    marginTop: 12,
  },
  statHint: { color: colors.textMuted, fontSize: 12, marginTop: 3 },

  columns: {},
  columnsRow: { flexDirection: 'row', gap: 14, alignItems: 'stretch' },
  columnCard: { flex: 1, minWidth: 0, marginBottom: 0 },
  balanceCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EEF2FA',
    ...shadows.card,
  },
  balanceHeading: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  balanceIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E4EEFF',
    borderRadius: 20,
    marginRight: 10,
  },
  balanceHeadingCopy: { flex: 1 },
  balanceTitle: { ...typography.cardTitle, color: colors.text },
  balanceSubtitle: { color: colors.textMuted, fontSize: 12, marginTop: 1 },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: '#EEF2FA',
  },
  balanceMember: { flex: 1, flexDirection: 'row', alignItems: 'center', marginRight: spacing.sm },
  balanceMemberCopy: { flex: 1, minWidth: 0 },
  balanceAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E4EEFF',
    marginRight: 10,
  },
  balanceInitial: { color: colors.primary, fontSize: 12.5, fontWeight: '700' },
  balanceName: { color: colors.text, fontSize: 13.5, fontWeight: '700' },
  balanceDetail: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  balanceValue: { alignItems: 'flex-end' },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: spacing.radiusFull,
  },
  statusPillText: { fontSize: 10.5, fontWeight: '700' },
  balanceAmount: { fontSize: 13.5, fontWeight: '700', marginTop: 4 },
  resteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: '#EEF2FA',
  },
  resteLabel: { color: colors.textMuted, fontSize: 12.5, fontWeight: '600' },
  resteValue: { color: colors.warning, fontSize: 14, fontWeight: '800' },
  settlementCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EEF2FA',
    ...shadows.card,
  },
  settlementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: '#EEF2FA',
  },
  settlementPeople: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  settlementName: { flexShrink: 1, color: colors.text, fontSize: 13.5, fontWeight: '600' },
  settlementArrow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E4EEFF',
  },
  settlementAmount: { color: colors.primary, fontSize: 13.5, fontWeight: '700' },

  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 10,
  },
  sectionTitle: { ...typography.section, color: colors.text, flexShrink: 1 },
  historyCount: {
    marginLeft: 8,
    minWidth: 24,
    height: 22,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E2E8F5',
  },
  historyCountText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EEF2FA',
    marginBottom: 10,
    ...shadows.card,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    color: colors.text,
    fontSize: 14,
  },
  filtersScroll: { flexGrow: 0, marginBottom: 10 },
  filtersRow: { gap: 8, paddingRight: 8, alignItems: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: spacing.radiusFull,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E2E8F5',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipDot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { color: '#475569', fontSize: 12.5, fontWeight: '600' },
  chipTextActive: { color: colors.white, fontWeight: '700' },

  depenseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#EEF2FA',
    ...shadows.card,
  },
  categoryIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    marginRight: 12,
  },
  depenseDetails: { flex: 1, minWidth: 0, marginRight: spacing.sm },
  depenseTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  depenseDescription: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  depenseMeta: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  participantMeta: { color: colors.primary, fontSize: 11, fontWeight: '600', marginTop: 3 },
  amountColumn: { alignItems: 'flex-end' },
  depenseAmount: { color: colors.text, fontSize: 15, fontWeight: '800' },
  convertedAmount: { color: colors.textMuted, fontSize: 11, marginTop: 2, maxWidth: 120, textAlign: 'right' },
  depenseActions: { flexDirection: 'row', gap: 6, marginTop: 8 },
  rowAction: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButton: { backgroundColor: '#E4EEFF' },
  deleteButton: { backgroundColor: colors.dangerSoft },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    minHeight: 220,
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EEF2FA',
  },
  emptyIcon: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E4EEFF',
    borderRadius: 26,
    marginBottom: 14,
  },
  emptyTitle: { ...typography.cardTitle, color: colors.text, textAlign: 'center' },
  emptyCopy: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 320,
  },
  emptyAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 18,
    ...shadows.hero,
  },
  emptyActionText: { color: colors.white, fontSize: 13.5, fontWeight: '700' },

  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 22,
    ...shadows.floating,
  },
  modalIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft,
    marginBottom: 12,
  },
  modalTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  modalCopy: {
    color: colors.textMuted,
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18, alignSelf: 'stretch' },
  modalCancel: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCancelText: { color: colors.text, fontSize: 14, fontWeight: '700' },
  modalConfirm: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.danger,
  },
  modalConfirmText: { color: colors.white, fontSize: 14, fontWeight: '700' },
});
