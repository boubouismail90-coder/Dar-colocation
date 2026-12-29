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
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { shadows } from '../../../theme/shadows';
import { typography } from '../../../theme/typography';

export default function CoursesScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const estDesktop = width >= spacing.desktopBreakpoint;
  const nomGroupe = useSelector((state) => state.group.groupe?.nom);
  const [article, setArticle] = useState('');
  const [quantite, setQuantite] = useState('');
  const [articles, setArticles] = useState([]);

  const ajouterArticle = () => {
    const nom = article.trim();
    if (!nom) return;
    setArticles((actuels) => [...actuels, { id: `${Date.now()}`, nom, quantite: quantite.trim(), montant: '', coche: false }]);
    setArticle('');
    setQuantite('');
  };
  const basculerArticle = (id) => setArticles((actuels) => actuels.map((item) => item.id === id ? { ...item, coche: !item.coche } : item));
  const changerMontant = (id, valeur) => {
    const montant = valeur.replace(/[^\d,.]/g, '').replace(',', '.');
    setArticles((actuels) => actuels.map((item) => item.id === id ? { ...item, montant } : item));
  };
  const enregistrerDepense = (item) => navigation?.navigate('Dépenses', {
    screen: 'AjouterDepense',
    params: {
      prefill: {
        titre: item.nom,
        montant: item.montant.trim() ? Number(item.montant.replace(',', '.')) : null,
        devise: 'MAD',
        description: item.quantite ? `Quantité achetée : ${item.quantite}` : '',
      },
    },
  });
  const restants = articles.filter((item) => !item.coche).length;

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
          <Text style={styles.eyebrow}>LES ESSENTIELS DU QUOTIDIEN</Text>
          <Text style={styles.title}>Courses</Text>
          <Text style={styles.subtitle}>{nomGroupe || 'Une liste claire, des courses faciles.'}</Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name="cart" size={20} color={colors.info} />
        </View>
      </View>

      <View style={[styles.layout, estDesktop && styles.layoutRow]}>
        <View style={styles.mainColumn}>
          <View style={styles.sectionRow}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>À ne pas oublier</Text>
              <Text style={styles.sectionSubtitle}>Cochez les articles au fil de vos achats</Text>
            </View>
            <View style={styles.listIcon}>
              <Ionicons name="list-outline" size={17} color={colors.info} />
            </View>
          </View>

          <View style={styles.addCard}>
            <TextInput
              style={styles.input}
              value={article}
              onChangeText={setArticle}
              onSubmitEditing={ajouterArticle}
              placeholder="Ex. Lait, tomates…"
              placeholderTextColor={colors.textMuted}
              returnKeyType="done"
              maxLength={50}
            />
            <TextInput
              style={styles.quantityInput}
              value={quantite}
              onChangeText={setQuantite}
              onSubmitEditing={ajouterArticle}
              placeholder="Qté (ex. 2 L)"
              placeholderTextColor={colors.textMuted}
              returnKeyType="done"
              maxLength={20}
              accessibilityLabel="Quantité nécessaire"
            />
            <TouchableOpacity
              style={styles.addButton}
              onPress={ajouterArticle}
              accessibilityRole="button"
              accessibilityLabel="Ajouter à la liste"
            >
              <Ionicons name="add" size={20} color={colors.white} />
            </TouchableOpacity>
          </View>

          {articles.length ? (
            <View style={styles.listCard}>
              {articles.map((item, index) => (
                <View key={item.id} style={[styles.item, index > 0 && styles.itemBorder]}>
                  <TouchableOpacity
                    style={styles.itemToggle}
                    onPress={() => basculerArticle(item.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.coche }}
                    accessibilityLabel={`${item.nom}, ${item.coche ? 'acheté' : 'à acheter'}`}
                  >
                    <View style={[styles.checkbox, item.coche && styles.checked]}>
                      {item.coche ? <Ionicons name="checkmark" size={14} color={colors.white} /> : null}
                    </View>
                    <View style={styles.itemCopy}>
                      <Text style={[styles.itemText, item.coche && styles.itemDone]}>{item.nom}</Text>
                      {item.quantite ? <Text style={styles.quantityText}>{item.quantite}</Text> : null}
                    </View>
                  </TouchableOpacity>
                  {item.coche ? (
                    <View style={styles.expenseActions}>
                      <TextInput
                        style={styles.priceInput}
                        value={item.montant}
                        onChangeText={(value) => changerMontant(item.id, value)}
                        placeholder="Prix (MAD)"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="decimal-pad"
                        accessibilityLabel={`Prix de ${item.nom} en dirhams`}
                      />
                      <TouchableOpacity
                        style={styles.expenseButton}
                        onPress={() => enregistrerDepense(item)}
                        accessibilityRole="button"
                        accessibilityLabel={`Ajouter ${item.nom} comme dépense`}
                      >
                        <Ionicons name="receipt-outline" size={15} color={colors.info} />
                        <Text style={styles.expenseButtonText}>Ajouter la dépense</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Ionicons name="bag-handle-outline" size={24} color={colors.info} />
              </View>
              <Text style={styles.emptyTitle}>Votre liste est prête</Text>
              <Text style={styles.emptyText}>
                Ajoutez les produits à acheter et gardez tout sous la main.
              </Text>
            </View>
          )}

          {articles.some((item) => item.coche) ? (
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.clearButton}
              onPress={() => setArticles((actuels) => actuels.filter((item) => !item.coche))}
            >
              <Ionicons name="trash-outline" size={15} color={colors.danger} />
              <Text style={styles.clearText}>Retirer les articles cochés</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={[styles.sideColumn, estDesktop && styles.sideColumnDesktop]}>
          <View style={styles.summary}>
            <View style={styles.summaryIcon}>
              <Ionicons name="basket-outline" size={19} color={colors.info} />
            </View>
            <View style={styles.summaryCopy}>
              <Text style={styles.summaryTitle}>Liste de courses</Text>
              <Text style={styles.summarySubtitle}>
                {articles.length
                  ? `${restants} article${restants > 1 ? 's' : ''} à prendre`
                  : 'Ajoutez les produits dont vous avez besoin'}
              </Text>
            </View>
            <View style={styles.count}>
              <Text style={styles.countText}>{restants}</Text>
            </View>
          </View>

          <View style={styles.note}>
            <Ionicons name="information-circle-outline" size={17} color={colors.info} />
            <Text style={styles.noteText}>Touchez un article pour le cocher une fois acheté.</Text>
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
  eyebrow: { ...typography.kicker, color: colors.info, marginBottom: 6 },
  title: { ...typography.display, color: colors.text },
  subtitle: { color: colors.textMuted, fontSize: 14, marginTop: 4 },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.infoSoft,
  },
  layout: {},
  layoutRow: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  mainColumn: { flex: 1, minWidth: 0 },
  sideColumn: { marginTop: 16 },
  sideColumnDesktop: { width: 320, marginTop: 0 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionHeading: { flex: 1, marginRight: 10 },
  sectionTitle: { ...typography.section, color: colors.text },
  sectionSubtitle: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  listIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.infoSoft,
  },
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusMd,
    padding: 6,
    marginBottom: 12,
    ...shadows.card,
  },
  input: { flex: 1, minWidth: 0, minHeight: 42, paddingHorizontal: 10, color: colors.text, fontSize: 14 },
  quantityInput: { width: 92, minWidth: 0, minHeight: 42, paddingHorizontal: 6, color: colors.text, fontSize: 12, borderLeftWidth: 1, borderLeftColor: colors.border },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.info,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusLg,
    paddingHorizontal: spacing.md,
    ...shadows.card,
  },
  item: { minHeight: 54, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', paddingVertical: 6 },
  itemBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  itemToggle: { flex: 1, minWidth: 130, minHeight: 54, flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checked: { backgroundColor: colors.info, borderColor: colors.info },
  itemCopy: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  itemText: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '500' },
  quantityText: { color: colors.info, fontSize: 12, fontWeight: '600' },
  expenseActions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginLeft: 32 },
  priceInput: { width: 100, minHeight: 36, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 8, color: colors.text, fontSize: 12 },
  expenseButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 8, borderRadius: 8, backgroundColor: colors.infoSoft },
  expenseButtonText: { color: colors.info, fontSize: 11, fontWeight: '600' },
  itemDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
  emptyCard: {
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusLg,
    ...shadows.card,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.infoSoft,
    marginBottom: 12,
  },
  emptyTitle: { ...typography.cardTitle, color: colors.text },
  emptyText: {
    maxWidth: 250,
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 5,
  },
  clearButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  clearText: { color: colors.danger, fontSize: 12, fontWeight: '600', marginLeft: 6 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: spacing.radiusLg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  summaryIcon: {
    width: 38,
    height: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.infoSoft,
  },
  summaryCopy: { flex: 1, marginLeft: 10, marginRight: 8 },
  summaryTitle: { ...typography.cardTitle, color: colors.text },
  summarySubtitle: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  count: {
    minWidth: 30,
    height: 28,
    borderRadius: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.infoSoft,
  },
  countText: { color: colors.info, fontSize: 12, fontWeight: '700' },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: spacing.radiusMd,
    backgroundColor: colors.infoSoft,
    marginTop: 12,
  },
  noteText: { flex: 1, color: colors.text, fontSize: 12, lineHeight: 17, marginLeft: 8, opacity: 0.8 },
});
