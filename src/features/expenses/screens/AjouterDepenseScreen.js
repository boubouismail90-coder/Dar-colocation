import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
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
import { ajouterDepense, modifierDepense } from '../expensesSlice';
import { CATEGORIES } from '../categories';
import { obtenirTauxChangeDetaille } from '../services/exchangeRateService';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { shadows } from '../../../theme/shadows';
import { typography } from '../../../theme/typography';

const DEVISES = ['MAD', 'EUR'];
const MEMBRES_VIDES = [];

const formaterDateSaisie = (valeur) => {
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) return '';
  const jour = String(date.getDate()).padStart(2, '0');
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  return `${jour}/${mois}/${date.getFullYear()}`;
};

const analyserDateSaisie = (texte) => {
  const resultat = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(String(texte).trim());
  if (!resultat) return null;
  const jour = Number(resultat[1]);
  const mois = Number(resultat[2]);
  const annee = Number(resultat[3]);
  const date = new Date(annee, mois - 1, jour, 12, 0, 0);
  if (
    date.getFullYear() !== annee ||
    date.getMonth() !== mois - 1 ||
    date.getDate() !== jour
  ) {
    return null;
  }
  return date;
};

export default function AjouterDepenseScreen({ navigation, route }) {
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const estDesktop = width >= spacing.desktopBreakpoint;
  const membres = useSelector(
    (state) => state.group.groupe?.membres ?? MEMBRES_VIDES
  );
  const depenseInitiale = route?.params?.depense ?? null;
  const prefill = route?.params?.prefill ?? null;
  const modeEdition = Boolean(depenseInitiale);

  const [titre, setTitre] = useState(depenseInitiale?.titre ?? prefill?.titre ?? '');
  const [description, setDescription] = useState(depenseInitiale?.description ?? prefill?.description ?? '');
  const [montant, setMontant] = useState(
    depenseInitiale?.montant != null ? String(depenseInitiale.montant) : ''
  );
  const [devise, setDevise] = useState(depenseInitiale?.devise ?? 'MAD');
  const [categorie, setCategorie] = useState(() => {
    const initiale = depenseInitiale?.categorie;
    return CATEGORIES.some((option) => option.nom === initiale)
      ? initiale
      : CATEGORIES[0].nom;
  });
  const [dateTexte, setDateTexte] = useState(() =>
    formaterDateSaisie(depenseInitiale?.date ?? new Date())
  );
  const [payeurId, setPayeurId] = useState(
    String(depenseInitiale?.payeurId ?? membres[0]?.id ?? '')
  );
  const [participantsIds, setParticipantsIds] = useState(() =>
    depenseInitiale?.participantsIds?.length
      ? depenseInitiale.participantsIds.map(String)
      : membres.map((membre) => String(membre.id))
  );
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);
  const [conversion, setConversion] = useState(null);
  const [erreurTaux, setErreurTaux] = useState('');

  useEffect(() => {
    const payeurExiste = membres.some(
      (membre) => String(membre.id) === String(payeurId)
    );
    if (!payeurExiste) setPayeurId(String(membres[0]?.id ?? ''));

    const idsValides = new Set(membres.map((membre) => String(membre.id)));
    setParticipantsIds((actuels) => {
      const filtres = actuels.filter((id) => idsValides.has(String(id)));
      return filtres.length ? filtres : membres.map((membre) => String(membre.id));
    });
  }, [membres, payeurId]);

  useEffect(() => {
    if (!modeEdition && prefill) {
      setTitre(prefill.titre ?? '');
      setDescription(prefill.description ?? '');
    }
  }, [modeEdition, prefill?.titre, prefill?.description]);

  useEffect(() => {
    const montantNombre = Number(montant.replace(',', '.'));
    if (!montant.trim() || !Number.isFinite(montantNombre) || montantNombre <= 0) {
      setConversion(null);
      setErreurTaux('');
      return undefined;
    }

    let actif = true;
    const temporisateur = setTimeout(async () => {
      try {
        const taux = await obtenirTauxChangeDetaille(devise, 'MAD');
        if (actif) {
          setConversion({ montantMAD: Math.round(montantNombre * taux.taux * 100) / 100, ...taux });
          setErreurTaux('');
        }
      } catch (error) {
        if (actif) setErreurTaux(error.message || 'Taux de change indisponible.');
      }
    }, devise === 'MAD' ? 0 : 250);

    return () => {
      actif = false;
      clearTimeout(temporisateur);
    };
  }, [devise, montant]);

  const basculerParticipant = (id) => {
    const identifiant = String(id);
    setParticipantsIds((actuels) =>
      actuels.includes(identifiant)
        ? actuels.filter((participantId) => participantId !== identifiant)
        : [...actuels, identifiant]
    );
  };

  const handleEnregistrer = async () => {
    const titrePropre = titre.trim();
    const montantNombre = Number(montant.replace(',', '.'));

    if (!titrePropre || !montant.trim() || !Number.isFinite(montantNombre)) {
      setErreur('Veuillez renseigner un titre et un montant valide.');
      return;
    }
    if (montantNombre <= 0) {
      setErreur('Le montant doit être supérieur à zéro.');
      return;
    }
    const dateDepense = analyserDateSaisie(dateTexte);
    if (!dateDepense) {
      setErreur('Renseignez une date valide au format JJ/MM/AAAA.');
      return;
    }
    if (membres.length === 0) {
      setErreur('Crée une colocation et ajoute au moins un membre avant d’enregistrer une dépense.');
      return;
    }
    if (!payeurId) {
      setErreur('Sélectionnez la personne qui a payé.');
      return;
    }
    if (participantsIds.length === 0) {
      setErreur('Sélectionnez au moins un participant pour répartir la dépense.');
      return;
    }

    setErreur('');
    setChargement(true);
    try {
      const detailTaux = await obtenirTauxChangeDetaille(devise, 'MAD');
      const montantMAD = Math.round(montantNombre * detailTaux.taux * 100) / 100;
      const payeur = membres.find(
        (membre) => String(membre.id) === String(payeurId)
      );

      const donnees = {
        id: modeEdition ? depenseInitiale.id : Date.now().toString(),
        titre: titrePropre,
        montant: montantNombre,
        devise,
        montantMAD,
        tauxChange: detailTaux.taux,
        tauxSource: detailTaux.source,
        tauxDate: detailTaux.dateMiseAJour,
        tauxEstime: detailTaux.estime,
        categorie,
        payeurId: String(payeur?.id ?? ''),
        payeurNom: payeur?.nom ?? 'Colocation',
        participantsIds,
        date: dateDepense.toISOString(),
        description: description.trim(),
      };
      dispatch(modeEdition ? modifierDepense(donnees) : ajouterDepense(donnees));
      navigation?.goBack();
    } catch (error) {
      setErreur(error.message || 'Impossible de récupérer le taux de change.');
    } finally {
      setChargement(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          estDesktop ? styles.scrollContentDesktop : styles.scrollContentMobile,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.pageHeader}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Retour aux dépenses"
            style={styles.backButton}
            onPress={() => navigation?.goBack()}
          >
            <Ionicons name="arrow-back" size={18} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.pageHeaderCopy}>
            <Text style={styles.eyebrow}>
              {modeEdition ? 'MODIFICATION' : 'NOUVELLE ENTRÉE'}
            </Text>
            <Text style={styles.title}>
              {modeEdition ? 'Modifier la dépense' : 'Nouvelle dépense'}
            </Text>
            <Text style={styles.subtitle}>
              {modeEdition
                ? 'Mets à jour les informations de cette dépense.'
                : 'Ajoute une dépense partagée avec ta colocation.'}
            </Text>
          </View>
        </View>

        <View style={[styles.card, estDesktop ? styles.cardDesktop : styles.cardMobile]}>
          {erreur ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
              <Text style={styles.error}>{erreur}</Text>
            </View>
          ) : null}

          <View style={[styles.columns, estDesktop && styles.columnsRow]}>
            <View style={[styles.column, estDesktop && styles.columnDesktop, estDesktop && styles.columnFirst]}>
              <Text style={[styles.sectionLabel, styles.sectionLabelFirst]}>Détails</Text>
              <Text style={styles.label}>Titre</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex. Courses du weekend"
                placeholderTextColor={colors.textMuted}
                value={titre}
                onChangeText={setTitre}
                maxLength={80}
                returnKeyType="next"
              />

              <Text style={styles.label}>Description (facultative)</Text>
              <TextInput
                style={[styles.input, styles.descriptionInput]}
                placeholder="Un détail utile pour la colocation"
                placeholderTextColor={colors.textMuted}
                value={description}
                onChangeText={setDescription}
                maxLength={180}
                multiline
                textAlignVertical="top"
              />

              <Text style={styles.sectionLabel}>Catégorie</Text>
              <View style={styles.categoryGrid}>
                {CATEGORIES.map((option) => {
                  const active = categorie === option.nom;
                  return (
                    <TouchableOpacity
                      key={option.nom}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.categoryOption, active && styles.categoryActive]}
                      onPress={() => setCategorie(option.nom)}
                    >
                      <Ionicons
                        name={option.icone}
                        size={16}
                        color={active ? colors.white : colors.textMuted}
                      />
                      <Text
                        style={[styles.categoryText, active && styles.categoryTextActive]}
                      >
                        {option.nom}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Date de la dépense</Text>
              <View style={styles.dateRow}>
                <View style={styles.dateIconBox}>
                  <Ionicons name="calendar-outline" size={17} color={colors.textMuted} />
                </View>
                <TextInput
                  style={[styles.input, styles.dateInput]}
                  placeholder="JJ/MM/AAAA"
                  placeholderTextColor={colors.textMuted}
                  value={dateTexte}
                  onChangeText={setDateTexte}
                  maxLength={10}
                  keyboardType="numbers-and-punctuation"
                />
              </View>
            </View>

            <View style={[styles.column, estDesktop && styles.columnDesktop]}>
              <Text style={[styles.sectionLabel, estDesktop && styles.sectionLabelFirst]}>Montant</Text>
              <View style={styles.amountRow}>
                <TextInput
                  style={[styles.input, styles.amountInput]}
                  placeholder="0,00"
                  placeholderTextColor={colors.textMuted}
                  value={montant}
                  onChangeText={(value) => {
                    const nettoye = value.replace(/[^\d,.]/g, '').replace(',', '.');
                    const [entier = '', decimal = ''] = nettoye.split('.');
                    setMontant(nettoye.includes('.') ? `${entier}.${decimal.slice(0, 2)}` : entier);
                  }}
                  keyboardType="decimal-pad"
                />
                <View style={styles.currencyOptions}>
                  {DEVISES.map((option) => (
                    <TouchableOpacity
                      key={option}
                      accessibilityRole="button"
                      accessibilityState={{ selected: devise === option }}
                      style={[
                        styles.currencyOption,
                        devise === option && styles.currencyOptionActive,
                      ]}
                      onPress={() => setDevise(option)}
                    >
                      <Text
                        style={[
                          styles.currencyText,
                          devise === option && styles.currencyTextActive,
                        ]}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <Text style={styles.helper}>
                Le montant d’origine reste en {devise}; le total partagé est calculé en MAD.
              </Text>
              {conversion ? (
                <View style={styles.conversionBox}>
                  <View style={styles.conversionIcon}>
                    <Ionicons name="swap-horizontal-outline" size={16} color={colors.primary} />
                  </View>
                  <View style={styles.conversionCopy}>
                    <Text style={styles.conversionAmount}>
                      {new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(conversion.montantMAD)} MAD
                    </Text>
                    {conversion.estime ? (
                      <Text style={styles.conversionInfo}>
                        {conversion.source} — pas un taux en temps réel.
                      </Text>
                    ) : (
                      <TouchableOpacity
                        accessibilityRole="link"
                        onPress={() => Linking.openURL('https://www.exchangerate-api.com').catch(() => {})}
                      >
                        <Text style={styles.sourceLink}>
                          Source : {conversion.source}{conversion.dateMiseAJour ? ` · mis à jour le ${new Date(conversion.dateMiseAJour).toLocaleDateString('fr-FR')}` : ''}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ) : null}
              {erreurTaux ? <Text style={styles.rateError}>{erreurTaux}</Text> : null}

              {membres.length > 0 ? (
                <>
                  <Text style={styles.sectionLabel}>Répartition</Text>
                  <Text style={styles.label}>Payé par</Text>
                  <View style={styles.memberList}>
                    {membres.map((membre) => {
                      const active = String(payeurId) === String(membre.id);
                      return (
                        <TouchableOpacity
                          key={membre.id}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={[styles.memberOption, active && styles.memberActive]}
                          onPress={() => setPayeurId(membre.id)}
                        >
                          <Ionicons
                            name={active ? 'checkmark-circle' : 'person-circle-outline'}
                            size={18}
                            color={active ? colors.primary : colors.textMuted}
                          />
                          <Text style={[styles.memberName, active && styles.memberNameActive]}>
                            {membre.nom}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <Text style={styles.label}>Participants à la dépense</Text>
                  <Text style={styles.helper}>
                    Le montant sera divisé entre les membres sélectionnés.
                  </Text>
                  <View style={styles.memberList}>
                    {membres.map((membre) => {
                      const selectionne = participantsIds.includes(String(membre.id));
                      return (
                        <TouchableOpacity
                          key={`participant-${membre.id}`}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: selectionne }}
                          style={[styles.memberOption, selectionne && styles.memberActive]}
                          onPress={() => basculerParticipant(membre.id)}
                        >
                          <Ionicons
                            name={selectionne ? 'checkmark-circle' : 'ellipse-outline'}
                            size={18}
                            color={selectionne ? colors.primary : colors.textMuted}
                          />
                          <Text style={[styles.memberName, selectionne && styles.memberNameActive]}>
                            {membre.nom}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              ) : (
                <View style={styles.noMembers}>
                  <Ionicons name="people-outline" size={19} color={colors.primary} />
                  <View style={styles.noMembersCopy}>
                    <Text style={styles.noMembersText}>
                      Crée une colocation avant d’enregistrer une dépense.
                    </Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.noMembersAction}
                      onPress={() => navigation?.navigate('Groupe')}
                    >
                      <Text style={styles.noMembersActionText}>Créer ma colocation</Text>
                      <Ionicons name="arrow-forward" size={15} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            style={[
              styles.submitButton,
              estDesktop && styles.submitButtonDesktop,
              chargement && styles.submitDisabled,
            ]}
            onPress={handleEnregistrer}
            disabled={chargement}
            activeOpacity={0.86}
          >
            {chargement ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Text style={styles.submitText}>
                  {modeEdition ? 'Enregistrer les modifications' : 'Enregistrer la dépense'}
                </Text>
                <Ionicons name="checkmark-circle-outline" size={18} color={colors.white} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { width: '100%', alignSelf: 'center' },
  scrollContentMobile: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: spacing.xl,
  },
  scrollContentDesktop: {
    maxWidth: 980,
    paddingHorizontal: 32,
    paddingTop: 28,
    paddingBottom: 40,
  },
  pageHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  backButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusMd,
    marginRight: 12,
  },
  pageHeaderCopy: { flex: 1 },
  eyebrow: { ...typography.kicker, color: colors.primary, marginBottom: 4 },
  title: { ...typography.title, color: colors.text },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: 3 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radiusLg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  cardMobile: { padding: 18 },
  cardDesktop: { padding: 28 },
  columns: {},
  columnsRow: { flexDirection: 'row', gap: 28 },
  column: { minWidth: 0 },
  columnDesktop: { flex: 1 },
  columnFirst: {
    paddingRight: 28,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  sectionLabel: {
    ...typography.kicker,
    color: colors.primary,
    marginBottom: 12,
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sectionLabelFirst: {
    marginTop: 0,
    paddingTop: 0,
    borderTopWidth: 0,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    borderRadius: spacing.radiusMd,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: spacing.md,
    color: colors.text,
    fontSize: 14,
    minHeight: 46,
  },
  descriptionInput: { minHeight: 84 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  amountInput: { flex: 1, minWidth: 0, marginBottom: 0, fontSize: 16, fontWeight: '700' },
  currencyOptions: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: spacing.radiusMd,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
  },
  currencyOption: {
    minWidth: 46,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 7,
  },
  currencyOptionActive: { backgroundColor: colors.primary },
  currencyText: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  currencyTextActive: { color: colors.white },
  helper: { color: colors.textMuted, fontSize: 12, lineHeight: 17, marginBottom: spacing.md },
  conversionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.primarySoft,
    borderRadius: spacing.radiusMd,
    padding: 12,
    marginTop: -spacing.xs,
    marginBottom: spacing.md,
  },
  conversionIcon: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  conversionCopy: { flex: 1 },
  conversionAmount: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  conversionInfo: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  sourceLink: { color: colors.primary, fontSize: 11, lineHeight: 16, marginTop: 3, textDecorationLine: 'underline' },
  rateError: { color: colors.warning, fontSize: 12, marginTop: -spacing.xs, marginBottom: spacing.md },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xs },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    borderRadius: spacing.radiusFull,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  categoryActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  categoryText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  categoryTextActive: { color: colors.white, fontWeight: '700' },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  dateIconBox: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: spacing.radiusMd,
    backgroundColor: colors.surface,
  },
  dateInput: { flex: 1, minWidth: 0, marginBottom: 0 },
  memberList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  memberOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    borderRadius: spacing.radiusMd,
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  memberActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  memberName: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  memberNameActive: { color: colors.primary, fontWeight: '700' },
  noMembers: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.primarySoft,
    borderRadius: spacing.radiusMd,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  noMembersCopy: { flex: 1 },
  noMembersText: { color: colors.text, fontSize: 12, lineHeight: 18 },
  noMembersAction: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  noMembersActionText: { color: colors.primary, fontSize: 12, fontWeight: '700', marginRight: spacing.xs },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: spacing.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: spacing.md,
  },
  error: { flex: 1, color: colors.danger, fontSize: 12, lineHeight: 17, marginLeft: 8 },
  submitButton: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    minHeight: 46,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: spacing.radiusMd,
    marginTop: 22,
    ...shadows.hero,
  },
  submitButtonDesktop: { alignSelf: 'flex-end', minWidth: 240 },
  submitDisabled: { opacity: 0.7 },
  submitText: { color: colors.white, fontSize: 14, fontWeight: '700' },
});
