import React, { useState } from 'react';
import {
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
import {
  ajouterTachePlanning,
  basculerTachePlanning,
  supprimerTachePlanning,
} from '../planningSlice';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { shadows } from '../../../theme/shadows';
import { typography } from '../../../theme/typography';

function dateVersISO(valeur) {
  const correspondance = valeur.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!correspondance) return null;
  const [, jour, mois, annee] = correspondance;
  const date = new Date(Number(annee), Number(mois) - 1, Number(jour));
  if (
    date.getFullYear() !== Number(annee) ||
    date.getMonth() !== Number(mois) - 1 ||
    date.getDate() !== Number(jour)
  ) return null;
  return `${annee}-${mois}-${jour}`;
}

function aujourdHuiISO() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateDansUneSemaineISO() {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function afficherDate(dateISO) {
  const [annee, mois, jour] = dateISO.split('-');
  return `${jour}/${mois}/${annee}`;
}

export default function MenageScreen() {
  const { width } = useWindowDimensions();
  const estDesktop = width >= spacing.desktopBreakpoint;
  const dispatch = useDispatch();
  const membres = useSelector((state) => state.group.groupe?.membres ?? []);
  const taches = useSelector((state) => state.planning.taches);
  const [titre, setTitre] = useState('');
  const [dateDebut, setDateDebut] = useState(() => afficherDate(aujourdHuiISO()));
  const [dateEcheance, setDateEcheance] = useState(() => afficherDate(dateDansUneSemaineISO()));
  const [erreur, setErreur] = useState('');

  const ajouterTache = () => {
    const nom = titre.trim();
    const debutISO = dateVersISO(dateDebut);
    const echeanceISO = dateVersISO(dateEcheance);
    if (!nom) {
      setErreur('Donnez un nom à la tâche.');
      return;
    }
    if (!debutISO || !echeanceISO) {
      setErreur('Saisissez les dates au format JJ/MM/AAAA.');
      return;
    }
    if (debutISO > echeanceISO) {
      setErreur('La date de fin doit être après la date de début.');
      return;
    }

    dispatch(ajouterTachePlanning({
      id: `${Date.now()}`,
      titre: nom,
      dateDebut: debutISO,
      dateEcheance: echeanceISO,
      faite: false,
    }));
    setTitre('');
    setErreur('');
  };

  const tachesTriees = [...taches].sort((a, b) => a.dateEcheance.localeCompare(b.dateEcheance));
  const restantes = taches.filter((item) => !item.faite).length;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        estDesktop ? styles.contentDesktop : styles.contentMobile,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pageHeader}>
        <View style={styles.pageHeaderCopy}>
          <Text style={styles.eyebrow}>LA MAISON, EN HARMONIE</Text>
          <Text style={styles.title}>Ménage</Text>
          <Text style={styles.subtitle}>Planifiez les tâches et leurs dates limites.</Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name="sparkles" size={20} color={colors.sage} />
        </View>
      </View>

      <View style={[styles.layout, estDesktop && styles.layoutRow]}>
        <View style={styles.mainColumn}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Planning des tâches</Text>
            <Text style={styles.sectionSubtitle}>Choisissez quand commencer et quand terminer</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.fieldLabel}>Tâche</Text>
            <TextInput
              style={styles.input}
              value={titre}
              onChangeText={(valeur) => { setTitre(valeur); setErreur(''); }}
              onSubmitEditing={ajouterTache}
              placeholder="Ex. Nettoyer la cuisine"
              placeholderTextColor={colors.textMuted}
              returnKeyType="next"
              maxLength={60}
              accessibilityLabel="Nom de la tâche"
            />

            <View style={[styles.dateRow, estDesktop && styles.dateRowDesktop]}>
              <View style={styles.dateField}>
                <Text style={styles.fieldLabel}>Date de début</Text>
                <View style={styles.dateInputWrap}>
                  <Ionicons name="calendar-outline" size={16} color={colors.sage} />
                  <TextInput
                    style={styles.dateInput}
                    value={dateDebut}
                    onChangeText={(valeur) => { setDateDebut(valeur); setErreur(''); }}
                    placeholder="JJ/MM/AAAA"
                    placeholderTextColor={colors.textMuted}
                    maxLength={10}
                    accessibilityLabel="Date de début au format jour mois année"
                  />
                </View>
              </View>
              <View style={styles.dateField}>
                <Text style={styles.fieldLabel}>À terminer avant</Text>
                <View style={styles.dateInputWrap}>
                  <Ionicons name="flag-outline" size={16} color={colors.sage} />
                  <TextInput
                    style={styles.dateInput}
                    value={dateEcheance}
                    onChangeText={(valeur) => { setDateEcheance(valeur); setErreur(''); }}
                    placeholder="JJ/MM/AAAA"
                    placeholderTextColor={colors.textMuted}
                    maxLength={10}
                    accessibilityLabel="Date limite au format jour mois année"
                  />
                </View>
              </View>
            </View>

            {erreur ? <Text style={styles.errorText}>{erreur}</Text> : null}
            <TouchableOpacity
              style={styles.addButton}
              onPress={ajouterTache}
              accessibilityRole="button"
              accessibilityLabel="Ajouter la tâche au planning"
            >
              <Ionicons name="add" size={18} color={colors.white} />
              <Text style={styles.addButtonText}>Ajouter au planning</Text>
            </TouchableOpacity>
          </View>

          {tachesTriees.length ? (
            <View style={styles.listCard}>
              {tachesTriees.map((item, index) => (
                <View key={item.id} style={[styles.task, index > 0 && styles.taskBorder]}>
                  <TouchableOpacity
                    style={styles.taskCheckArea}
                    onPress={() => dispatch(basculerTachePlanning(item.id))}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.faite }}
                    accessibilityLabel={`Marquer ${item.titre} comme ${item.faite ? 'à faire' : 'terminée'}`}
                  >
                    <View style={[styles.checkbox, item.faite && styles.checked]}>
                      {item.faite ? <Ionicons name="checkmark" size={14} color={colors.white} /> : null}
                    </View>
                    <View style={styles.taskCopy}>
                      <Text style={[styles.taskTitle, item.faite && styles.taskDone]}>{item.titre}</Text>
                      <Text style={styles.taskDates}>
                        Du {afficherDate(item.dateDebut)} · Jusqu’au {afficherDate(item.dateEcheance)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => dispatch(supprimerTachePlanning(item.id))}
                    accessibilityRole="button"
                    accessibilityLabel={`Supprimer ${item.titre}`}
                  >
                    <Ionicons name="trash-outline" size={17} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Ionicons name="calendar-outline" size={24} color={colors.sage} />
              </View>
              <Text style={styles.emptyTitle}>Votre planning commence ici</Text>
              <Text style={styles.emptyText}>
                Ajoutez une tâche avec sa date de début et sa date limite.
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.sideColumn, estDesktop && styles.sideColumnDesktop]}>
          <View style={styles.summary}>
            <View style={styles.summaryIcon}>
              <Ionicons name="calendar-outline" size={19} color={colors.sage} />
            </View>
            <View style={styles.summaryCopy}>
              <Text style={styles.summaryTitle}>Planning de la colocation</Text>
              <Text style={styles.summarySubtitle}>
                {membres.length
                  ? `${membres.length} membre${membres.length > 1 ? 's' : ''} dans votre groupe`
                  : 'Organisez les tâches et leurs échéances'}
              </Text>
            </View>
            <View style={styles.count}>
              <Text style={styles.countText}>{restantes}</Text>
            </View>
          </View>

          <View style={styles.note}>
            <Ionicons name="information-circle-outline" size={17} color={colors.sage} />
            <Text style={styles.noteText}>Les tâches sont enregistrées. Touchez la case pour les marquer comme terminées.</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: spacing.screenMax, alignSelf: 'center' },
  contentMobile: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: spacing.tabBarSpace },
  contentDesktop: { paddingHorizontal: 32, paddingTop: 28, paddingBottom: 40 },
  pageHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 22 },
  pageHeaderCopy: { flex: 1, marginRight: 12 },
  eyebrow: { ...typography.kicker, color: colors.sage, marginBottom: 6 },
  title: { ...typography.display, color: colors.text },
  subtitle: { color: colors.textMuted, fontSize: 14, marginTop: 4 },
  headerIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sageSoft },
  layout: {},
  layoutRow: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  mainColumn: { flex: 1, minWidth: 0 },
  sideColumn: { marginTop: 16 },
  sideColumnDesktop: { width: 320, marginTop: 0 },
  sectionRow: { marginBottom: 12 },
  sectionTitle: { ...typography.section, color: colors.text },
  sectionSubtitle: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  formCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusLg, padding: 16, marginBottom: 12, ...shadows.card },
  fieldLabel: { color: colors.text, fontSize: 12, fontWeight: '600', marginBottom: 6 },
  input: { minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusMd, paddingHorizontal: 12, color: colors.text, fontSize: 14 },
  dateRow: { gap: 12, marginTop: 14 },
  dateRowDesktop: { flexDirection: 'row' },
  dateField: { flex: 1, minWidth: 0 },
  dateInputWrap: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusMd, paddingHorizontal: 10 },
  dateInput: { flex: 1, minWidth: 0, color: colors.text, fontSize: 13 },
  errorText: { color: colors.danger, fontSize: 12, marginTop: 10 },
  addButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 14, borderRadius: spacing.radiusMd, backgroundColor: colors.sage, marginTop: 14 },
  addButtonText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  listCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusLg, paddingHorizontal: spacing.md, ...shadows.card },
  task: { minHeight: 66, flexDirection: 'row', alignItems: 'center' },
  taskBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  taskCheckArea: { flex: 1, minWidth: 0, minHeight: 66, flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  checked: { backgroundColor: colors.sage, borderColor: colors.sage },
  taskCopy: { flex: 1, minWidth: 0, paddingVertical: 10 },
  taskTitle: { color: colors.text, fontSize: 14, fontWeight: '500' },
  taskDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
  taskDates: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  deleteButton: { width: 38, height: 42, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
  emptyCard: { minHeight: 190, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusLg, ...shadows.card },
  emptyIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sageSoft, marginBottom: 12 },
  emptyTitle: { ...typography.cardTitle, color: colors.text },
  emptyText: { maxWidth: 250, color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 5 },
  summary: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 14, borderRadius: spacing.radiusLg, borderWidth: 1, borderColor: colors.border, ...shadows.card },
  summaryIcon: { width: 38, height: 38, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sageSoft },
  summaryCopy: { flex: 1, marginLeft: 10, marginRight: 8 },
  summaryTitle: { ...typography.cardTitle, color: colors.text },
  summarySubtitle: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  count: { minWidth: 30, height: 28, borderRadius: 8, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sageSoft },
  countText: { color: colors.sage, fontSize: 12, fontWeight: '700' },
  note: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: spacing.radiusMd, backgroundColor: colors.sageSoft, marginTop: 12 },
  noteText: { flex: 1, color: colors.text, fontSize: 12, lineHeight: 17, marginLeft: 8, opacity: 0.8 },
});
