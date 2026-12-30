import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { ajouterDepense, modifierDepense } from '../expensesSlice';
import { CATEGORIES } from '../categories';
import { obtenirTauxChangeDetaille } from '../services/exchangeRateService';
import { programmerRappelEcheance } from '../services/rappelsService';
import { colors } from '../../../theme/colors';
import { shadows, spacing } from '../../../theme/spacing';

const DEVISES = ['MAD', 'EUR'];
const LISTE_VIDE = [];

// Convertit une date en texte au format JJ/MM/AAAA
function formaterDateSaisie(valeur) {
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) return '';
  const jour = String(date.getDate()).padStart(2, '0');
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  return `${jour}/${mois}/${date.getFullYear()}`;
}

// Transforme un texte JJ/MM/AAAA en objet Date (ou null si invalide)
function analyserDateSaisie(texte) {
  const match = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(texte.trim());
  if (!match) return null;
  const jour = Number(match[1]);
  const mois = Number(match[2]);
  const annee = Number(match[3]);
  const date = new Date(annee, mois - 1, jour, 12, 0, 0);

  if (
    date.getFullYear() !== annee ||
    date.getMonth() !== mois - 1 ||
    date.getDate() !== jour
  ) {
    return null;
  }
  return date;
}

export default function AjouterDepenseScreen({ navigation, route }) {
  const dispatch = useDispatch();
  const membres = useSelector(
    (state) => state.group.groupe?.membres ?? LISTE_VIDE
  );

  const depenseInitiale = route?.params?.depense ?? null;
  const modeEdition = Boolean(depenseInitiale);

  // Champs du formulaire
  const [titre, setTitre] = useState(depenseInitiale?.titre ?? '');
  const [description, setDescription] = useState(depenseInitiale?.description ?? '');
  const [devise, setDevise] = useState(depenseInitiale?.devise ?? 'MAD');
  const [categorie, setCategorie] = useState(
    CATEGORIES.some((c) => c.nom === depenseInitiale?.categorie)
      ? depenseInitiale.categorie
      : CATEGORIES[0].nom
  );
  const [dateTexte, setDateTexte] = useState(() =>
    formaterDateSaisie(depenseInitiale?.date ?? new Date())
  );
  const [dateEcheanceTexte, setDateEcheanceTexte] = useState(() =>
    depenseInitiale?.dateEcheance
      ? formaterDateSaisie(depenseInitiale.dateEcheance)
      : ''
  );

  // Liste des articles (le total est calculé automatiquement)
  const [articles, setArticles] = useState(() => {
    if (depenseInitiale?.articles?.length > 0) {
      return depenseInitiale.articles.map((article, index) => ({
        id: String(article.id ?? `article-${index}`),
        nom: String(article.nom ?? ''),
        prix: String(article.prix ?? ''),
      }));
    }
    return [
      {
        id: 'article-0',
        nom: depenseInitiale?.titre ?? '',
        prix: depenseInitiale?.montant != null ? String(depenseInitiale.montant) : '',
      },
    ];
  });

  // Payeur et participants
  const [payeurId, setPayeurId] = useState(
    String(depenseInitiale?.payeurId ?? membres[0]?.id ?? '')
  );
  const [participantsIds, setParticipantsIds] = useState(() =>
    depenseInitiale?.participantsIds?.length
      ? depenseInitiale.participantsIds.map(String)
      : membres.map((m) => String(m.id))
  );

  // État d'interface (validation, chargement, aperçu du taux de change)
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);
  const [conversion, setConversion] = useState(null);

  // Calcul du montant total à partir des lignes d'articles
  const total =
    Math.round(
      articles.reduce((somme, article) => {
        const prix = Number(String(article.prix).replace(',', '.'));
        return somme + (Number.isFinite(prix) && prix > 0 ? prix : 0);
      }, 0) * 100
    ) / 100;

  // Aperçu automatique de la conversion MAD <-> EUR via l'API REST
  useEffect(() => {
    if (total <= 0) {
      return undefined;
    }

    let actif = true;
    const cible = devise === 'MAD' ? 'EUR' : 'MAD';
    const timer = setTimeout(async () => {
      try {
        const detail = await obtenirTauxChangeDetaille(devise, cible);
        if (actif) {
          setConversion({
            montant: Math.round(total * detail.taux * 100) / 100,
            devise: cible,
            source: detail.source,
            estime: detail.estime,
          });
        }
      } catch (_erreur) {
        if (actif) setConversion(null);
      }
    }, 300);

    return () => {
      actif = false;
      clearTimeout(timer);
    };
  }, [total, devise]);

  // Gestion des articles
  const modifierArticle = (id, champ, valeur) => {
    setArticles((actuels) =>
      actuels.map((a) => (a.id === id ? { ...a, [champ]: valeur } : a))
    );
  };

  const ajouterArticle = () => {
    setArticles((actuels) => [
      ...actuels,
      { id: `article-${Date.now()}-${actuels.length}`, nom: '', prix: '' },
    ]);
  };

  const supprimerArticle = (id) => {
    setArticles((actuels) =>
      actuels.length > 1
        ? actuels.filter((a) => a.id !== id)
        : [{ ...actuels[0], nom: '', prix: '' }]
    );
  };

  // Ajout / retrait d'un participant
  const basculerParticipant = (id) => {
    const idTexte = String(id);
    setParticipantsIds((actuels) =>
      actuels.includes(idTexte)
        ? actuels.filter((p) => p !== idTexte)
        : [...actuels, idTexte]
    );
  };

  // Validation et enregistrement de la dépense
  const handleEnregistrer = async () => {
    const titrePropre = titre.trim();
    const articlesValides = articles.filter(
      (a) => a.nom.trim() || a.prix.trim()
    );
    const articleInvalide = articlesValides.some((a) => {
      const prix = Number(a.prix.replace(',', '.'));
      return !a.nom.trim() || !Number.isFinite(prix) || prix <= 0;
    });

    if (!titrePropre || articlesValides.length === 0 || articleInvalide) {
      setErreur('Renseigne le titre, puis le nom et le prix de chaque article.');
      return;
    }

    const dateDepense = analyserDateSaisie(dateTexte);
    if (!dateDepense) {
      setErreur('Date invalide. Utilise le format JJ/MM/AAAA.');
      return;
    }

    const dateEcheance = dateEcheanceTexte.trim()
      ? analyserDateSaisie(dateEcheanceTexte)
      : null;
    if (dateEcheanceTexte.trim() && !dateEcheance) {
      setErreur('Date d’échéance invalide. Utilise le format JJ/MM/AAAA.');
      return;
    }

    if (membres.length === 0) {
      setErreur('Ajoute d’abord des membres dans l’onglet Groupe.');
      return;
    }
    if (!payeurId) {
      setErreur('Sélectionne la personne qui a payé.');
      return;
    }
    if (participantsIds.length === 0) {
      setErreur('Sélectionne au moins un participant.');
      return;
    }

    setErreur('');
    setChargement(true);

    try {
      const detailTaux = await obtenirTauxChangeDetaille(devise, 'MAD');
      const montantMAD = Math.round(total * detailTaux.taux * 100) / 100;

      let dateEcheanceISO = null;
      if (dateEcheance) {
        dateEcheance.setHours(9, 0, 0, 0);
        dateEcheanceISO = dateEcheance.toISOString();
      }

      // Programme un rappel local si une date d'échéance est renseignée
      let rappelNotificationId = null;
      try {
        rappelNotificationId = await programmerRappelEcheance({
          ancienneNotificationId: depenseInitiale?.rappelNotificationId,
          titre: titrePropre,
          dateEcheance: dateEcheanceISO,
        });
      } catch (_erreurNotif) {
        rappelNotificationId = null;
      }

      const payeur = membres.find((m) => String(m.id) === String(payeurId));
      const donnees = {
        id: modeEdition ? depenseInitiale.id : Date.now().toString(),
        titre: titrePropre,
        description: description.trim(),
        montant: total,
        devise,
        montantMAD,
        articles: articlesValides.map((a) => ({
          id: a.id,
          nom: a.nom.trim(),
          prix: Math.round(Number(a.prix.replace(',', '.')) * 100) / 100,
        })),
        tauxChange: detailTaux.taux,
        tauxSource: detailTaux.source,
        tauxDate: detailTaux.dateMiseAJour,
        tauxEstime: detailTaux.estime,
        categorie,
        payeurId: String(payeur?.id ?? ''),
        payeurNom: payeur?.nom ?? 'Colocataire',
        participantsIds,
        date: dateDepense.toISOString(),
        dateEcheance: dateEcheanceISO,
        rappelNotificationId,
      };

      dispatch(modeEdition ? modifierDepense(donnees) : ajouterDepense(donnees));
      navigation?.goBack();
    } catch (e) {
      setErreur(e.message || 'Impossible d’enregistrer la dépense.');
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
        contentContainerStyle={styles.contenu}
        keyboardShouldPersistTaps="handled"
      >
        {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}

        {/* Titre et note */}
        <Text style={styles.label}>Titre</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex : Facture d'électricité"
          placeholderTextColor={colors.textMuted}
          value={titre}
          onChangeText={setTitre}
        />

        <Text style={styles.label}>Note (optionnel)</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex : Mois de décembre"
          placeholderTextColor={colors.textMuted}
          value={description}
          onChangeText={setDescription}
        />

        {/* Devise */}
        <Text style={styles.label}>Devise</Text>
        <View style={styles.rangeeChips}>
          {DEVISES.map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.chip, devise === d && styles.chipActif]}
              onPress={() => setDevise(d)}
            >
              <Text style={[styles.texteChip, devise === d && styles.texteChipActif]}>
                {d}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Articles et montant total */}
        <Text style={styles.label}>Articles / Montant</Text>
        {articles.map((article, index) => (
          <View key={article.id} style={styles.ligneArticle}>
            <TextInput
              style={[styles.input, styles.champNomArticle]}
              placeholder={`Article ${index + 1}`}
              placeholderTextColor={colors.textMuted}
              value={article.nom}
              onChangeText={(valeur) => modifierArticle(article.id, 'nom', valeur)}
            />
            <TextInput
              style={[styles.input, styles.champPrix]}
              placeholder="Prix"
              placeholderTextColor={colors.textMuted}
              value={article.prix}
              onChangeText={(valeur) =>
                modifierArticle(article.id, 'prix', valeur.replace(/[^\d,.]/g, ''))
              }
              keyboardType="decimal-pad"
            />
            <TouchableOpacity
              accessibilityLabel="Supprimer cet article"
              style={styles.boutonSupprimerArticle}
              onPress={() => supprimerArticle(article.id)}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>
        ))}

        <TouchableOpacity style={styles.lienAjout} onPress={ajouterArticle}>
          <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.texteLienAjout}>Ajouter un article</Text>
        </TouchableOpacity>

        <View style={styles.carteTotal}>
          <Text style={styles.labelTotal}>
            Total : {total.toFixed(2).replace('.', ',')} {devise}
          </Text>
          {total > 0 && conversion ? (
            <Text style={styles.detailConversion}>
              ≈ {conversion.montant.toFixed(2).replace('.', ',')} {conversion.devise} (
              {conversion.source})
            </Text>
          ) : null}
        </View>

        {/* Catégorie */}
        <Text style={styles.label}>Catégorie</Text>
        <View style={styles.rangeeChips}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.nom}
              style={[styles.chip, categorie === cat.nom && styles.chipActif]}
              onPress={() => setCategorie(cat.nom)}
            >
              <Text
                style={[
                  styles.texteChip,
                  categorie === cat.nom && styles.texteChipActif,
                ]}
              >
                {cat.nom}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Dates */}
        <Text style={styles.label}>Date (JJ/MM/AAAA)</Text>
        <TextInput
          style={styles.input}
          placeholder="30/12/2026"
          placeholderTextColor={colors.textMuted}
          value={dateTexte}
          onChangeText={setDateTexte}
        />

        <Text style={styles.label}>Date d’échéance (optionnel)</Text>
        <TextInput
          style={styles.input}
          placeholder="JJ/MM/AAAA"
          placeholderTextColor={colors.textMuted}
          value={dateEcheanceTexte}
          onChangeText={setDateEcheanceTexte}
        />

        {/* Payeur */}
        <Text style={styles.label}>Payé par</Text>
        {membres.length === 0 ? (
          <Text style={styles.infoVide}>
            Ajoute des colocataires dans l’onglet Groupe pour répartir la dépense.
          </Text>
        ) : (
          <View style={styles.rangeeChips}>
            {membres.map((membre) => {
              const actif = String(membre.id) === String(payeurId);
              return (
                <TouchableOpacity
                  key={String(membre.id)}
                  style={[styles.chip, actif && styles.chipActif]}
                  onPress={() => setPayeurId(String(membre.id))}
                >
                  <Text style={[styles.texteChip, actif && styles.texteChipActif]}>
                    {membre.nom}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Participants */}
        <Text style={styles.label}>Partagé entre</Text>
        <View style={styles.rangeeChips}>
          {membres.map((membre) => {
            const actif = participantsIds.includes(String(membre.id));
            return (
              <TouchableOpacity
                key={String(membre.id)}
                style={[styles.chip, actif && styles.chipActif]}
                onPress={() => basculerParticipant(membre.id)}
              >
                <Text style={[styles.texteChip, actif && styles.texteChipActif]}>
                  {membre.nom}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Bouton d'enregistrement */}
        <TouchableOpacity
          style={[styles.bouton, chargement && styles.boutonDesactive]}
          onPress={handleEnregistrer}
          disabled={chargement}
        >
          {chargement ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.texteBouton}>
              {modeEdition ? 'Enregistrer les modifications' : 'Ajouter la dépense'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  contenu: { padding: spacing.md, paddingBottom: spacing.xl },

  erreur: {
    backgroundColor: colors.dangerSoft,
    color: colors.danger,
    padding: spacing.sm,
    borderRadius: spacing.radiusSm,
    marginBottom: spacing.md,
    fontSize: 13,
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    marginBottom: spacing.xs,
    minHeight: 48,
  },

  ligneArticle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  champNomArticle: { flex: 1 },
  champPrix: { width: 90 },
  boutonSupprimerArticle: { padding: spacing.sm, marginBottom: spacing.xs },

  lienAjout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginVertical: spacing.xs,
  },
  texteLienAjout: { color: colors.primary, fontWeight: '600', fontSize: 14 },

  carteTotal: {
    backgroundColor: colors.primaryLight,
    borderRadius: spacing.radiusMd,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  labelTotal: { fontSize: 18, fontWeight: '800', color: colors.primary },
  detailConversion: { fontSize: 12, color: colors.textMuted, marginTop: 2 },

  rangeeChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xs,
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

  infoVide: { fontSize: 13, color: colors.textMuted, marginBottom: spacing.sm },

  bouton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: spacing.md,
    minHeight: 54,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
    ...shadows.button,
  },
  boutonDesactive: { opacity: 0.7 },
  texteBouton: { color: colors.white, fontSize: 16, fontWeight: 'bold' },
});
