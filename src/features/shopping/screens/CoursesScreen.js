import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import {
  ajouterArticle,
  basculerArticle,
  supprimerArticle,
  viderArticlesAchetes,
} from '../shoppingSlice';
import { colors } from '../../../theme/colors';
import { shadows, spacing } from '../../../theme/spacing';

// Tableaux vides constants : évitent les warnings Redux
const ARTICLES_VIDES = [];
const MEMBRES_VIDES = [];

export default function CoursesScreen({ navigation }) {
  const dispatch = useDispatch();
  const utilisateur = useSelector((state) => state.auth.utilisateur);
  const articles = useSelector(
    (state) => state.shopping?.articles ?? ARTICLES_VIDES
  );
  const membres = useSelector(
    (state) => state.group.groupe?.membres ?? MEMBRES_VIDES
  );

  const [nom, setNom] = useState('');
  const [quantite, setQuantite] = useState('1');
  const [erreur, setErreur] = useState('');

  const articlesAAcheter = articles.filter((article) => !article.achete).length;
  const articlesAchetes = articles.length - articlesAAcheter;

  const handleAjouter = () => {
    const nomPropre = nom.trim();
    const quantiteNombre = Number(quantite);

    if (!nomPropre) {
      setErreur("Veuillez entrer le nom de l'article.");
      return;
    }

    if (!Number.isFinite(quantiteNombre) || quantiteNombre <= 0) {
      setErreur('La quantité doit être un nombre supérieur à 0.');
      return;
    }

    const dejaPresent = articles.some(
      (article) =>
        !article.achete &&
        article.nom.toLowerCase() === nomPropre.toLowerCase()
    );
    if (dejaPresent) {
      setErreur('Cet article est déjà dans la liste.');
      return;
    }

    setErreur('');
    dispatch(
      ajouterArticle({
        id: Date.now().toString(),
        nom: nomPropre,
        quantite: quantiteNombre,
        ajouteParId: utilisateur?.id ?? null,
        ajouteParNom: utilisateur?.nom || 'Colocataire',
        dateAjout: new Date().toISOString(),
      })
    );
    setNom('');
    setQuantite('1');
  };

  const handleSupprimer = (article) => {
    Alert.alert('Supprimer', `Retirer « ${article.nom} » de la liste ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => dispatch(supprimerArticle(article.id)),
      },
    ]);
  };

  const handleViderAchetes = () => {
    if (articlesAchetes === 0) return;

    Alert.alert(
      'Vider les articles achetés',
      `Retirer ${articlesAchetes} article(s) déjà acheté(s) ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Vider',
          style: 'destructive',
          onPress: () => dispatch(viderArticlesAchetes()),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.titre}>Liste de courses</Text>
      <Text style={styles.sousTitre}>
        {membres.length > 0
          ? `${articlesAAcheter} article(s) à acheter · ${membres.length} colocataire(s)`
          : `${articlesAAcheter} article(s) à acheter`}
      </Text>

      <TouchableOpacity
        style={styles.boutonFrigo}
        onPress={() => navigation.navigate('Frigo')}
      >
        <Ionicons name="snow-outline" size={18} color={colors.primary} />
        <Text style={styles.texteFrigo}>Voir le frigo</Text>
      </TouchableOpacity>

      <View style={styles.carte}>
        <TextInput
          style={styles.input}
          placeholder="Ex. Lait, riz, savon..."
          placeholderTextColor={colors.textMuted}
          value={nom}
          onChangeText={setNom}
        />
        <View style={styles.rowInput}>
          <TextInput
            style={[styles.input, styles.inputQuantite]}
            placeholder="Qté"
            placeholderTextColor={colors.textMuted}
            value={quantite}
            onChangeText={setQuantite}
            keyboardType="numeric"
          />
          <TouchableOpacity style={styles.boutonAjout} onPress={handleAjouter}>
            <Ionicons name="add" size={22} color={colors.surface} />
            <Text style={styles.texteBouton}>Ajouter</Text>
          </TouchableOpacity>
        </View>
        {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
      </View>

      {articlesAchetes > 0 ? (
        <TouchableOpacity style={styles.boutonVider} onPress={handleViderAchetes}>
          <Text style={styles.texteVider}>Vider les articles achetés</Text>
        </TouchableOpacity>
      ) : null}

      <FlatList
        data={articles}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.liste}
        ListEmptyComponent={
          <Text style={styles.vide}>
            Aucun article pour le moment. Ajoute le premier produit de la
            colocation.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.article}>
            <TouchableOpacity
              style={styles.articleInfos}
              onPress={() => dispatch(basculerArticle(item.id))}
            >
              <Ionicons
                name={item.achete ? 'checkbox' : 'square-outline'}
                size={24}
                color={item.achete ? colors.success : colors.primary}
              />
              <View style={styles.articleTexte}>
                <Text
                  style={[styles.articleNom, item.achete && styles.articleAchete]}
                >
                  {item.nom}
                </Text>
                <Text style={styles.articleDetail}>
                  Qté {item.quantite} · ajouté par {item.ajouteParNom}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleSupprimer(item)}
              hitSlop={spacing.sm}
            >
              <Ionicons name="trash-outline" size={20} color={colors.danger} />
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  titre: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  sousTitre: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  boutonFrigo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    borderRadius: spacing.radiusFull,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  texteFrigo: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  carte: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radiusLg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
    color: colors.text,
    backgroundColor: colors.surfaceAlt,
    minHeight: 46,
  },
  rowInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  inputQuantite: {
    width: 72,
    marginBottom: 0,
  },
  boutonAjout: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    borderRadius: 12,
    minHeight: 46,
    paddingVertical: spacing.sm,
    ...shadows.button,
  },
  texteBouton: {
    color: colors.surface,
    fontWeight: 'bold',
  },
  erreur: {
    color: colors.danger,
    fontSize: 13,
    marginTop: spacing.sm,
  },
  boutonVider: {
    alignSelf: 'flex-end',
    marginBottom: spacing.sm,
  },
  texteVider: {
    color: colors.danger,
    fontWeight: '600',
  },
  liste: {
    paddingBottom: spacing.lg,
  },
  article: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusMd,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.card,
  },
  articleInfos: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginRight: spacing.sm,
  },
  articleTexte: {
    flex: 1,
  },
  articleNom: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  articleAchete: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  articleDetail: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  vide: {
    textAlign: 'center',
    color: colors.textMuted,
    marginTop: spacing.lg,
  },
});