import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { programmerRappelEcheance } from '../services/rappelsService';
import { notifierDepenseAuGroupe } from '../../../services/notificationsApi';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { shadows } from '../../../theme/shadows';
import { typography } from '../../../theme/typography';

const DEVISES = ['MAD', 'EUR'];
const MEMBRES_VIDES = [];

const formaterMontant = (montant) =>
  new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(montant);

// Formate une date pour l'afficher et la saisir au format JJ/MM/AAAA.
const formaterDateSaisie = (valeur) => {
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) return '';
  const jour = String(date.getDate()).padStart(2, '0');
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  return `${jour}/${mois}/${date.getFullYear()}`;
};

// Convertit une date saisie en objet Date et rejette les dates impossibles.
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

// Vérifie les champs du formulaire et renvoie les dates prêtes à enregistrer.
const validerFormulaire = ({
  titre,
  articles,
  montant,
  dateTexte,
  dateEcheanceTexte,
  membres,
  payeurId,
  participantsIds,
}) => {
  const titrePropre = titre.trim();
  const articlesRenseignes = articles.filter((article) =>
    article.nom.trim() || article.prix.trim()
  );
  const articleInvalide = articlesRenseignes.some((article) => {
    const prix = Number(article.prix.replace(',', '.'));
    return !article.nom.trim() || !article.prix.trim() || !Number.isFinite(prix) || prix <= 0;
  });

  if (!titrePropre || articlesRenseignes.length === 0 || articleInvalide) {
    return { erreur: 'Renseignez le titre, puis le nom et le prix de chaque produit.' };
  }
  if (montant <= 0) return { erreur: 'Le montant doit être supérieur à zéro.' };

  const dateDepense = analyserDateSaisie(dateTexte);
  if (!dateDepense) {
    return { erreur: 'Renseignez une date valide au format JJ/MM/AAAA.' };
  }

  const dateEcheance = dateEcheanceTexte.trim()
    ? analyserDateSaisie(dateEcheanceTexte)
    : null;
  if (dateEcheanceTexte.trim() && !dateEcheance) {
    return { erreur: 'Renseignez une date limite valide au format JJ/MM/AAAA.' };
  }
  if (dateEcheance) {
    const aujourdhui = new Date();
    aujourdhui.setHours(0, 0, 0, 0);
    if (dateEcheance < aujourdhui) {
      return { erreur: 'La date limite ne peut pas être dans le passé.' };
    }
  }
  if (membres.length === 0) {
    return { erreur: 'Crée une colocation et ajoute au moins un membre avant d’enregistrer une dépense.' };
  }
  if (!payeurId) return { erreur: 'Sélectionnez la personne qui a payé.' };
  if (participantsIds.length === 0) {
    return { erreur: 'Sélectionnez au moins un participant pour répartir la dépense.' };
  }

  return { erreur: '', titrePropre, articlesRenseignes, dateDepense, dateEcheance };
};

// Affiche le formulaire pour créer une dépense ou modifier une dépense existante.
export default function AjouterDepenseScreen({ navigation, route }) {
  // Donne accès à dispatch pour enregistrer le dépense dans Redux.
  const dispatch = useDispatch();
  // Lit la largeur actuelle pour adapter l'affichage au téléphone ou au grand écran.
  const { width } = useWindowDimensions();
  const estDesktop = width >= spacing.desktopBreakpoint;
  // Récupère les membres de la colocation depuis l'état Redux.
  const membres = useSelector(
    (state) => state.group.groupe?.membres ?? MEMBRES_VIDES
  );
  // Récupère le token de connexion utilisé pour appeler l'API.
  const authToken = useSelector((state) => state.auth.token);
  const depenseInitiale = route?.params?.depense ?? null;
  const prefill = route?.params?.prefill ?? null;
  const modeEdition = Boolean(depenseInitiale);
  const identifiantsMembres = membres.map((membre) => String(membre.id));
  const signatureMembres = JSON.stringify(identifiantsMembres);

  // Garde le titre saisi et préremplit le champ en mode édition.
  const [titre, setTitre] = useState(depenseInitiale?.titre ?? prefill?.titre ?? '');
  // Garde la description saisie dans le formulaire.
  const [description, setDescription] = useState(depenseInitiale?.description ?? prefill?.description ?? '');
  // Garde la liste des produits et initialise une ligne depuis les données existantes.
  const [articles, setArticles] = useState(() => {
    if (Array.isArray(depenseInitiale?.articles) && depenseInitiale.articles.length > 0) {
      return depenseInitiale.articles.map((article, index) => ({
        id: String(article.id ?? `article-${index}`),
        nom: String(article.nom ?? ''),
        prix: String(article.prix ?? ''),
      }));
    }
    const prixInitial = depenseInitiale?.montant ?? prefill?.montant;
    return [{
      id: 'article-0',
      nom: String(depenseInitiale?.titre ?? prefill?.titre ?? ''),
      prix: prixInitial != null ? String(prixInitial) : '',
    }];
  });
  const montantNombre = Math.round(articles.reduce((total, article) => {
    const prix = Number(String(article.prix).replace(',', '.'));
    return total + (Number.isFinite(prix) && prix > 0 ? prix : 0);
  }, 0) * 100) / 100;
  // Garde la devise choisie pour le montant de la dépense.
  const [devise, setDevise] = useState(depenseInitiale?.devise ?? prefill?.devise ?? 'MAD');
  // Garde la catégorie, ou choisit la première si l'ancienne n'est plus disponible.
  const [categorie, setCategorie] = useState(() => {
    const initiale = depenseInitiale?.categorie;
    return CATEGORIES.some((option) => option.nom === initiale)
      ? initiale
      : CATEGORIES[0].nom;
  });
  // Garde la date du dépense affichée au format JJ/MM/AAAA.
  const [dateTexte, setDateTexte] = useState(() =>
    formaterDateSaisie(depenseInitiale?.date ?? new Date())
  );
  // Garde la date limite optionnelle affichée au format JJ/MM/AAAA.
  const [dateEcheanceTexte, setDateEcheanceTexte] = useState(() =>
    depenseInitiale?.dateEcheance ? formaterDateSaisie(depenseInitiale.dateEcheance) : ''
  );
  // Garde l'identifiant du membre choisi comme payeur.
  const [payeurIdEnregistre, setPayeurId] = useState(
    String(depenseInitiale?.payeurId ?? membres[0]?.id ?? '')
  );
  const payeurId = identifiantsMembres.includes(payeurIdEnregistre)
    ? payeurIdEnregistre
    : identifiantsMembres[0] ?? '';
  // Garde les participants sélectionnés et les recale si la liste des membres change.
  const [selectionParticipants, setSelectionParticipants] = useState(() => ({
    signature: signatureMembres,
    ids: depenseInitiale?.participantsIds?.length
      ? depenseInitiale.participantsIds.map(String)
      : identifiantsMembres,
  }));
  const participantsIds = selectionParticipants.signature === signatureMembres
    ? selectionParticipants.ids.filter((id) => identifiantsMembres.includes(id))
    : identifiantsMembres;
  // Garde le message de validation à afficher si le formulaire est invalide.
  const [erreur, setErreur] = useState('');
  // Indique que l'enregistrement est en cours et désactive le bouton.
  const [chargement, setChargement] = useState(false);
  // Garde le résultat de conversion affiché sous le montant.
  const [conversion, setConversion] = useState(null);
  // Garde une erreur éventuelle lors de la récupération du taux de change.
  const [erreurTaux, setErreurTaux] = useState('');

  // Met à jour le montant converti quand le total ou la devise change.
  useEffect(() => {
    if (montantNombre <= 0) {
      return undefined;
    }

    let actif = true;
    const deviseConversion = devise === 'MAD' ? 'EUR' : 'MAD';
    const temporisateur = setTimeout(async () => {
      try {
        const taux = await obtenirTauxChangeDetaille(devise, deviseConversion);
        if (actif) {
          setConversion({
            montantConverti: Math.round(montantNombre * taux.taux * 100) / 100,
            deviseConversion,
            ...taux,
          });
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
  }, [devise, montantNombre]);

  // Ajoute ou retire un membre de la liste des participants à la dépense.
  const basculerParticipant = (id) => {
    const identifiant = String(id);
    const nouvelleSelection = participantsIds.includes(identifiant)
      ? participantsIds.filter((participantId) => participantId !== identifiant)
      : [...participantsIds, identifiant];
    setSelectionParticipants({ signature: signatureMembres, ids: nouvelleSelection });
  };

  // Nettoie et enregistre le prix saisi pour un article, puis invalide la conversion précédente.
  const changerPrixArticle = (id, value) => {
    const nettoye = value.replace(/[^\d,.]/g, '').replace(',', '.');
    const [entier = '', decimal = ''] = nettoye.split('.');
    const prix = nettoye.includes('.') ? `${entier}.${decimal.slice(0, 2)}` : entier;
    setArticles((actuels) => actuels.map((article) =>
      article.id === id ? { ...article, prix } : article
    ));
    setConversion(null);
    setErreurTaux('');
  };

  // Met à jour le nom de l'article correspondant dans le formulaire.
  const changerNomArticle = (id, nom) => {
    setArticles((actuels) => actuels.map((article) =>
      article.id === id ? { ...article, nom } : article
    ));
  };

  // Ajoute une ligne vide pour saisir un article supplémentaire.
  const ajouterArticle = () => {
    setArticles((actuels) => [
      ...actuels,
      { id: `article-${Date.now()}-${actuels.length}`, nom: '', prix: '' },
    ]);
  };

  // Supprime une ligne d'article, tout en gardant une ligne vide si c'est la dernière.
  const supprimerArticle = (id) => {
    setArticles((actuels) => actuels.length > 1
      ? actuels.filter((article) => article.id !== id)
      : actuels.map((article) => article.id === id ? { ...article, nom: '', prix: '' } : article)
    );
  };

  // Change la devise et efface les résultats ou erreurs de conversion précédents.
  const changerDevise = (value) => {
    setDevise(value);
    setConversion(null);
    setErreurTaux('');
  };

  // Valide le formulaire, calcule les montants, enregistre la dépense et avertit le groupe.
  const handleEnregistrer = async () => {
    const validation = validerFormulaire({
      titre,
      articles,
      montant: montantNombre,
      dateTexte,
      dateEcheanceTexte,
      membres,
      payeurId,
      participantsIds,
    });
    if (validation.erreur) {
      setErreur(validation.erreur);
      return;
    }
    const { titrePropre, articlesRenseignes, dateDepense, dateEcheance } = validation;

    setErreur('');
    setChargement(true);
    try {
      const detailTaux = await obtenirTauxChangeDetaille(devise, 'MAD');
      const montantMAD = Math.round(montantNombre * detailTaux.taux * 100) / 100;
      const dateEcheanceProgramme = dateEcheance ? new Date(dateEcheance) : null;
      dateEcheanceProgramme?.setHours(9, 0, 0, 0);
      const dateEcheanceISO = dateEcheanceProgramme?.toISOString() ?? null;
      let rappelNotificationId = null;
      try {
        rappelNotificationId = await programmerRappelEcheance({
          ancienneNotificationId: depenseInitiale?.rappelNotificationId,
          titre: titrePropre,
          dateEcheance: dateEcheanceISO,
        });
      } catch (erreurNotification) {
        console.warn('Rappel de facture non planifié :', erreurNotification);
      }
      const payeur = membres.find(
        (membre) => String(membre.id) === String(payeurId)
      );

      const donnees = {
        id: modeEdition ? depenseInitiale.id : Date.now().toString(),
        titre: titrePropre,
        montant: montantNombre,
        devise,
        montantMAD,
        articles: articlesRenseignes.map((article) => ({
          id: article.id,
          nom: article.nom.trim(),
          prix: Math.round(Number(article.prix.replace(',', '.')) * 100) / 100,
        })),
        tauxChange: detailTaux.taux,
        tauxSource: detailTaux.source,
        tauxDate: detailTaux.dateMiseAJour,
        tauxEstime: detailTaux.estime,
        categorie,
        payeurId: String(payeur?.id ?? ''),
        payeurNom: payeur?.nom ?? 'Colocation',
        participantsIds,
        date: dateDepense.toISOString(),
        dateEcheance: dateEcheanceISO,
        rappelNotificationId,
        description: description.trim(),
      };
      dispatch(modeEdition ? modifierDepense(donnees) : ajouterDepense(donnees));
      if (authToken) {
        let messageNotification = '';
        try {
          const resultatNotification = await notifierDepenseAuGroupe(authToken, donnees);
          messageNotification = resultatNotification.notificationsEnvoyees
            ? 'Une notification a été envoyée aux membres qui ont activé les notifications.'
            : 'Dépense enregistrée. Aucun appareil du groupe n’est encore inscrit aux notifications push.';
        } catch (erreurNotification) {
          messageNotification = `Dépense enregistrée, mais la notification du groupe a échoué : ${erreurNotification.message}`;
        }
        if (messageNotification) Alert.alert('Dépense enregistrée', messageNotification);
      }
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
              <Text style={styles.label}>Date limite de paiement (facultative)</Text>
              <View style={styles.dateRow}>
                <View style={styles.dateIconBox}>
                  <Ionicons name="alarm-outline" size={17} color={colors.textMuted} />
                </View>
                <TextInput
                  style={[styles.input, styles.dateInput]}
                  placeholder="JJ/MM/AAAA"
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Date limite de paiement"
                  value={dateEcheanceTexte}
                  onChangeText={setDateEcheanceTexte}
                  maxLength={10}
                  keyboardType="numbers-and-punctuation"
                />
              </View>
              <Text style={styles.helper}>Un rappel sera envoyé sur ce téléphone à 9 h le jour choisi.</Text>
            </View>

            <View style={[styles.column, estDesktop && styles.columnDesktop]}>
              <Text style={[styles.sectionLabel, estDesktop && styles.sectionLabelFirst]}>Montant</Text>
              <Text style={styles.helper}>Ajoute chaque article ou facture avec son montant en {devise}.</Text>
              {articles.map((article, index) => (
                <View key={article.id} style={styles.articleRow}>
                  <View style={styles.articleFields}>
                    <TextInput
                      style={[styles.input, styles.articleNameInput]}
                      placeholder={`Article ou facture ${index + 1}`}
                      placeholderTextColor={colors.textMuted}
                      accessibilityLabel={`Nom du produit ${index + 1}`}
                      value={article.nom}
                      onChangeText={(value) => changerNomArticle(article.id, value)}
                      maxLength={60}
                    />
                    <TextInput
                      style={[styles.input, styles.articlePriceInput]}
                      placeholder="Prix"
                      placeholderTextColor={colors.textMuted}
                      accessibilityLabel={`Prix du produit ${index + 1} en ${devise}`}
                      value={article.prix}
                      onChangeText={(value) => changerPrixArticle(article.id, value)}
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Supprimer le produit ${index + 1}`}
                    style={styles.removeArticleButton}
                    onPress={() => supprimerArticle(article.id)}
                  >
                    <Ionicons name="trash-outline" size={17} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.addArticleButton}
                onPress={ajouterArticle}
              >
                <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                <Text style={styles.addArticleText}>Ajouter un produit</Text>
              </TouchableOpacity>
              <View style={styles.totalBox}>
                <Text style={styles.totalLabel}>Montant total</Text>
                <Text style={styles.totalAmount}>
                  {formaterMontant(montantNombre)} {devise}
                </Text>
              </View>
              <View style={styles.amountRow}>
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
                      onPress={() => changerDevise(option)}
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
                      {formaterMontant(conversion.montantConverti)} {conversion.deviseConversion}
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
  amountRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  articleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  articleFields: { flex: 1, flexDirection: 'row', gap: spacing.sm, minWidth: 0 },
  articleNameInput: { flex: 1, minWidth: 0, marginBottom: spacing.sm },
  articlePriceInput: { width: 100, marginBottom: spacing.sm },
  removeArticleButton: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    borderRadius: spacing.radiusMd,
    backgroundColor: colors.dangerSoft,
  },
  addArticleButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 8,
    marginBottom: spacing.sm,
  },
  addArticleText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  totalBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primarySoft,
    borderRadius: spacing.radiusMd,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: spacing.sm,
  },
  totalLabel: { color: colors.text, fontSize: 14, fontWeight: '700' },
  totalAmount: { color: colors.primary, fontSize: 17, fontWeight: '800' },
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
