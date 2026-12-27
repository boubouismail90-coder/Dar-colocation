import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import {
  ajouterTache,
  modifierTache,
  reouvrirTache,
  supprimerTache,
  validerTache,
} from '../choresSlice';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

const FILTRES = [
  { cle: 'toutes', libelle: 'Toutes' },
  { cle: 'enCours', libelle: 'À faire' },
  { cle: 'terminees', libelle: 'Terminées' },
];

const MOIS_FR = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];
const JOURS_FR = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const FORMULAIRE_VIDE = {
  titre: '',
  description: '',
  membreId: null,
  dateEcheance: '',
};

const MEMBRES_VIDES = [];

function trouverProchainMembreId(taches, membres) {
  if (membres.length === 0) return null;

  const membresIds = new Set(membres.map((membre) => membre.id));
  const derniereTacheAttribuee = [...taches]
    .reverse()
    .find((tache) => membresIds.has(tache.membreId));
  const indexDernier = membres.findIndex(
    (membre) => membre.id === derniereTacheAttribuee?.membreId
  );

  return membres[(indexDernier + 1) % membres.length].id;
}

function lireDateEcheance(valeur) {
  if (!valeur || typeof valeur !== 'string') return null;

  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(valeur);
  const francais = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valeur);
  const annee = iso ? Number(iso[1]) : francais ? Number(francais[3]) : NaN;
  const mois = iso ? Number(iso[2]) : francais ? Number(francais[2]) : NaN;
  const jour = iso ? Number(iso[3]) : francais ? Number(francais[1]) : NaN;

  if (!Number.isInteger(annee) || mois < 1 || mois > 12) return null;
  const date = new Date(annee, mois - 1, jour, 12);
  if (
    !Number.isInteger(jour) ||
    date.getFullYear() !== annee ||
    date.getMonth() !== mois - 1 ||
    date.getDate() !== jour
  ) {
    return null;
  }
  return date;
}

function dateVersIso(date) {
  if (!date) return null;
  const deuxChiffres = (valeur) => String(valeur).padStart(2, '0');
  return `${date.getFullYear()}-${deuxChiffres(date.getMonth() + 1)}-${deuxChiffres(date.getDate())}`;
}

function formaterDateFrancaise(date) {
  if (!date) return '';
  const deuxChiffres = (valeur) => String(valeur).padStart(2, '0');
  return `${deuxChiffres(date.getDate())}/${deuxChiffres(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function afficherDateEcheance(valeur) {
  if (!valeur) return 'Sans échéance';
  const date = lireDateEcheance(valeur);
  return date ? formaterDateFrancaise(date) : 'Date enregistrée invalide';
}

export default function MenageScreen() {
  const dispatch = useDispatch();
  const taches = useSelector((state) => state.chores.taches);
  const membres = useSelector(
    (state) => state.group.groupe?.membres ?? MEMBRES_VIDES
  );
  const [filtre, setFiltre] = useState('toutes');
  const [formulaireVisible, setFormulaireVisible] = useState(false);
  const [tacheEnEdition, setTacheEnEdition] = useState(null);
  const [formulaire, setFormulaire] = useState(FORMULAIRE_VIDE);
  const [erreur, setErreur] = useState('');
  const [calendrierVisible, setCalendrierVisible] = useState(false);
  const [moisCalendrier, setMoisCalendrier] = useState(() => {
    const maintenant = new Date();
    return new Date(maintenant.getFullYear(), maintenant.getMonth(), 1, 12);
  });

  const tachesFiltrees = useMemo(() => {
    if (filtre === 'enCours') return taches.filter((tache) => !tache.terminee);
    if (filtre === 'terminees') return taches.filter((tache) => tache.terminee);
    return taches;
  }, [filtre, taches]);

  const cellulesCalendrier = useMemo(() => {
    const annee = moisCalendrier.getFullYear();
    const mois = moisCalendrier.getMonth();
    const decalage = (new Date(annee, mois, 1).getDay() + 6) % 7;
    const nombreJours = new Date(annee, mois + 1, 0).getDate();
    return Array.from({ length: 42 }, (_, index) => {
      const jour = index - decalage + 1;
      return jour >= 1 && jour <= nombreJours ? jour : null;
    });
  }, [moisCalendrier]);

  const ouvrirCreation = () => {
    setTacheEnEdition(null);
    setFormulaire({
      ...FORMULAIRE_VIDE,
      membreId: trouverProchainMembreId(taches, membres),
    });
    setErreur('');
    setFormulaireVisible(true);
  };

  const ouvrirEdition = (tache) => {
    setTacheEnEdition(tache.id);
    setFormulaire({
      titre: tache.titre,
      description: tache.description || '',
      membreId: tache.membreId,
      dateEcheance: tache.dateEcheance || '',
    });
    setErreur('');
    setFormulaireVisible(true);
  };

  const fermerFormulaire = () => {
    setCalendrierVisible(false);
    setFormulaireVisible(false);
    setTacheEnEdition(null);
    setFormulaire(FORMULAIRE_VIDE);
    setErreur('');
  };

  const enregistrerTache = () => {
    const titre = formulaire.titre.trim();
    if (!titre) {
      setErreur('Le titre de la tâche est obligatoire.');
      return;
    }
    if (membres.length === 0) {
      setErreur('Ajoutez d’abord un membre dans l’onglet Groupe.');
      return;
    }
    if (!formulaire.membreId || !membres.some((m) => m.id === formulaire.membreId)) {
      setErreur('Choisissez un membre du groupe.');
      return;
    }

    if (formulaire.dateEcheance && !lireDateEcheance(formulaire.dateEcheance)) {
      setErreur('L’ancienne échéance est invalide. Choisissez une date ou effacez-la.');
      return;
    }

    const donnees = {
      ...formulaire,
      titre,
      dateEcheance: formulaire.dateEcheance
        ? dateVersIso(lireDateEcheance(formulaire.dateEcheance))
        : null,
    };
    if (tacheEnEdition) {
      dispatch(modifierTache({ ...donnees, id: tacheEnEdition }));
    } else {
      dispatch(ajouterTache({ ...donnees, id: Date.now().toString() }));
    }
    fermerFormulaire();
  };

  const ouvrirCalendrier = () => {
    const dateSelectionnee = lireDateEcheance(formulaire.dateEcheance);
    const base = dateSelectionnee || new Date();
    setMoisCalendrier(new Date(base.getFullYear(), base.getMonth(), 1, 12));
    setErreur('');
    setCalendrierVisible(true);
  };

  const choisirJour = (jour) => {
    const date = new Date(
      moisCalendrier.getFullYear(),
      moisCalendrier.getMonth(),
      jour,
      12
    );
    changerChamp('dateEcheance', dateVersIso(date));
    setErreur('');
    setCalendrierVisible(false);
  };

  const changerMoisCalendrier = (decalage) => {
    setMoisCalendrier((moisActuel) =>
      new Date(moisActuel.getFullYear(), moisActuel.getMonth() + decalage, 1, 12)
    );
  };

  const afficherDetails = (tache) => {
    const membre = membres.find((item) => item.id === tache.membreId);
    Alert.alert(
      tache.titre,
      `${tache.description || 'Aucune description.'}\n\nAssignée à : ${membre?.nom || 'Membre indisponible'}\nÉchéance : ${afficherDateEcheance(tache.dateEcheance)}\nCréée le : ${afficherDateEcheance(tache.dateCreation)}`
    );
  };

  const confirmerSuppression = (tache) => {
    Alert.alert('Supprimer la tâche ?', `« ${tache.titre} » sera supprimée.`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => dispatch(supprimerTache(tache.id)),
      },
    ]);
  };

  const changerChamp = (champ, valeur) => {
    setFormulaire((precedent) => ({ ...precedent, [champ]: valeur }));
  };

  return (
    <ScrollView style={styles.ecran} contentContainerStyle={styles.contenu}>
      <View style={styles.entete}>
        <View>
          <Text style={styles.titrePage}>Ménage</Text>
          <Text style={styles.sousTitre}>Organisez les tâches de la colocation</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Ajouter une tâche"
          style={styles.boutonRond}
          onPress={formulaireVisible ? fermerFormulaire : ouvrirCreation}
        >
          <Ionicons name={formulaireVisible ? 'close' : 'add'} size={25} color={colors.surface} />
        </TouchableOpacity>
      </View>

      <View style={styles.resume}>
        <View style={styles.resumeItem}>
          <Text style={styles.resumeNombre}>{taches.filter((t) => !t.terminee).length}</Text>
          <Text style={styles.resumeLibelle}>À faire</Text>
        </View>
        <View style={styles.separateur} />
        <View style={styles.resumeItem}>
          <Text style={styles.resumeNombre}>{taches.filter((t) => t.terminee).length}</Text>
          <Text style={styles.resumeLibelle}>Terminées</Text>
        </View>
      </View>

      {formulaireVisible ? (
        <View style={styles.carte}>
          <Text style={styles.titreCarte}>{tacheEnEdition ? 'Modifier la tâche' : 'Nouvelle tâche'}</Text>
          <TextInput
            style={styles.input}
            placeholder="Titre de la tâche"
            placeholderTextColor={colors.textMuted}
            value={formulaire.titre}
            onChangeText={(valeur) => changerChamp('titre', valeur)}
            maxLength={80}
          />
          <TextInput
            style={[styles.input, styles.inputDescription]}
            placeholder="Description (facultative)"
            placeholderTextColor={colors.textMuted}
            value={formulaire.description}
            onChangeText={(valeur) => changerChamp('description', valeur)}
            multiline
            maxLength={240}
          />
          <Text style={styles.label}>Attribuer à</Text>
          <Text style={styles.aide}>La personne est proposée à tour de rôle selon les tâches déjà attribuées. Tu peux changer le choix.</Text>
          {membres.length ? (
            <View style={styles.choixMembres}>
              {membres.map((membre) => (
                <TouchableOpacity
                  key={membre.id}
                  style={[styles.puceMembre, formulaire.membreId === membre.id && styles.puceMembreActive]}
                  onPress={() => changerChamp('membreId', membre.id)}
                >
                  <Text style={[styles.textePuce, formulaire.membreId === membre.id && styles.textePuceActive]}>
                    {membre.nom}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <Text style={styles.aide}>Créez un groupe et ajoutez ses membres dans l’onglet Groupe.</Text>
          )}
          <Text style={styles.label}>Date d’échéance</Text>
          <View style={styles.ligneDate}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                formulaire.dateEcheance && lireDateEcheance(formulaire.dateEcheance)
                  ? `Changer la date d’échéance, ${formaterDateFrancaise(lireDateEcheance(formulaire.dateEcheance))}`
                  : 'Choisir une date d’échéance'
              }
              style={styles.champDate}
              onPress={ouvrirCalendrier}
            >
              <Ionicons name="calendar-outline" size={20} color={colors.primary} />
              <Text
                style={[
                  styles.texteChampDate,
                  !formulaire.dateEcheance && styles.texteDateVide,
                  formulaire.dateEcheance && !lireDateEcheance(formulaire.dateEcheance) && styles.texteDateInvalide,
                ]}
              >
                {formulaire.dateEcheance
                  ? formaterDateFrancaise(lireDateEcheance(formulaire.dateEcheance)) || 'Date invalide — choisir ou effacer'
                  : 'Choisir une date'}
              </Text>
              <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
            </TouchableOpacity>
            {formulaire.dateEcheance ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Effacer la date d’échéance"
                style={styles.boutonEffacerDate}
                onPress={() => {
                  changerChamp('dateEcheance', null);
                  setErreur('');
                }}
              >
                <Ionicons name="close-circle" size={22} color={colors.textMuted} />
                <Text style={styles.texteEffacerDate}>Effacer</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
          <View style={styles.actionsFormulaire}>
            <TouchableOpacity style={styles.boutonSecondaire} onPress={fermerFormulaire}>
              <Text style={styles.texteSecondaire}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.boutonPrincipal} onPress={enregistrerTache}>
              <Text style={styles.texteBouton}>{tacheEnEdition ? 'Enregistrer' : 'Créer la tâche'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <View style={styles.filtres}>
        {FILTRES.map((element) => (
          <TouchableOpacity
            key={element.cle}
            accessibilityRole="button"
            accessibilityState={{ selected: filtre === element.cle }}
            style={[styles.filtre, filtre === element.cle && styles.filtreActif]}
            onPress={() => setFiltre(element.cle)}
          >
            <Text style={[styles.texteFiltre, filtre === element.cle && styles.texteFiltreActif]}>
              {element.libelle}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tachesFiltrees.length === 0 ? (
        <View style={styles.vide}>
          <Ionicons name="sparkles-outline" size={34} color={colors.textMuted} />
          <Text style={styles.titreVide}>
            {taches.length === 0 ? 'Aucune tâche pour le moment' : 'Aucune tâche dans ce filtre'}
          </Text>
          <Text style={styles.aide}>
            {taches.length === 0 ? 'Ajoutez une tâche pour commencer à organiser le ménage.' : 'Essayez un autre filtre.'}
          </Text>
        </View>
      ) : (
        tachesFiltrees.map((tache) => {
          const membre = membres.find((item) => item.id === tache.membreId);
          return (
            <View key={tache.id} style={styles.tacheCarte}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={tache.terminee ? `Rouvrir ${tache.titre}` : `Terminer ${tache.titre}`}
                style={styles.boutonEtat}
                onPress={() => dispatch(tache.terminee ? reouvrirTache(tache.id) : validerTache(tache.id))}
              >
                <Ionicons
                  name={tache.terminee ? 'checkmark-circle' : 'ellipse-outline'}
                  size={25}
                  color={tache.terminee ? colors.success : colors.primary}
                />
              </TouchableOpacity>
              <TouchableOpacity style={styles.infosTache} onPress={() => afficherDetails(tache)}>
                <Text style={[styles.titreTache, tache.terminee && styles.tacheTerminee]}>{tache.titre}</Text>
                <Text style={styles.metaTache}>
                  {membre?.nom || 'Membre indisponible'} · Échéance : {afficherDateEcheance(tache.dateEcheance)}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Modifier ${tache.titre}`}
                style={styles.boutonIcone}
                onPress={() => ouvrirEdition(tache)}
              >
                <Ionicons name="create-outline" size={20} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Supprimer ${tache.titre}`}
                style={styles.boutonIcone}
                onPress={() => confirmerSuppression(tache)}
              >
                <Ionicons name="trash-outline" size={19} color={colors.danger} />
              </TouchableOpacity>
            </View>
          );
        })
      )}
      <Modal
        visible={calendrierVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCalendrierVisible(false)}
      >
        <View style={styles.fondModalDate}>
          <View style={styles.carteCalendrier}>
            <Text style={styles.titreCalendrier}>Choisir une date</Text>
            <View style={styles.enteteCalendrier}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Mois précédent"
                style={styles.boutonMois}
                onPress={() => changerMoisCalendrier(-1)}
              >
                <Ionicons name="chevron-back" size={22} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.moisCalendrier}>
                {MOIS_FR[moisCalendrier.getMonth()]} {moisCalendrier.getFullYear()}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Mois suivant"
                style={styles.boutonMois}
                onPress={() => changerMoisCalendrier(1)}
              >
                <Ionicons name="chevron-forward" size={22} color={colors.primary} />
              </TouchableOpacity>
            </View>
            <View style={styles.grilleCalendrier}>
              {JOURS_FR.map((jour) => (
                <Text key={jour} style={styles.nomJourCalendrier}>{jour}</Text>
              ))}
              {cellulesCalendrier.map((jour, index) => {
                if (!jour) return <View key={`vide-${index}`} style={styles.celluleJour} />;
                const date = new Date(
                  moisCalendrier.getFullYear(),
                  moisCalendrier.getMonth(),
                  jour,
                  12
                );
                const iso = dateVersIso(date);
                const dateCourante = lireDateEcheance(formulaire.dateEcheance);
                const selectionnee = dateCourante ? dateVersIso(dateCourante) === iso : false;
                return (
                  <TouchableOpacity
                    key={iso}
                    accessibilityRole="button"
                    accessibilityLabel={`Choisir le ${formaterDateFrancaise(date)}`}
                    accessibilityState={{ selected: selectionnee }}
                    style={[styles.celluleJour, selectionnee && styles.celluleJourActive]}
                    onPress={() => choisirJour(jour)}
                  >
                    <Text style={[styles.texteJour, selectionnee && styles.texteJourActive]}>{jour}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              style={styles.boutonFermerCalendrier}
              onPress={() => setCalendrierVisible(false)}
            >
              <Text style={styles.texteFermerCalendrier}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.background },
  contenu: { padding: spacing.md, paddingBottom: spacing.xl },
  entete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  titrePage: { fontSize: 24, fontWeight: 'bold', color: colors.primary },
  sousTitre: { fontSize: 13, color: colors.textMuted, marginTop: spacing.xs },
  boutonRond: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  resume: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: spacing.radiusMd, padding: spacing.md, marginBottom: spacing.md },
  resumeItem: { flex: 1, alignItems: 'center' },
  resumeNombre: { fontSize: 20, fontWeight: 'bold', color: colors.primary },
  resumeLibelle: { fontSize: 12, color: colors.textMuted, marginTop: spacing.xs },
  separateur: { width: 1, height: 32, backgroundColor: colors.border },
  carte: { backgroundColor: colors.surface, borderRadius: spacing.radiusMd, padding: spacing.md, marginBottom: spacing.md },
  titreCarte: { fontSize: 17, fontWeight: 'bold', color: colors.primary, marginBottom: spacing.md },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusSm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.sm, color: colors.text },
  inputDescription: { minHeight: 72, textAlignVertical: 'top' },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginTop: spacing.xs, marginBottom: spacing.sm },
  ligneDate: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  champDate: { flex: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusSm, backgroundColor: colors.surface, paddingHorizontal: spacing.md },
  texteChampDate: { flex: 1, color: colors.text, fontSize: 14 },
  texteDateVide: { color: colors.textMuted },
  texteDateInvalide: { color: colors.danger, fontSize: 12 },
  boutonEffacerDate: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs },
  texteEffacerDate: { color: colors.textMuted, fontSize: 12 },
  fondModalDate: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.md, backgroundColor: 'rgba(0, 0, 0, 0.45)' },
  carteCalendrier: { width: '100%', maxWidth: 360, backgroundColor: colors.surface, borderRadius: spacing.radiusMd, padding: spacing.md },
  titreCalendrier: { color: colors.primary, fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: spacing.sm },
  enteteCalendrier: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  boutonMois: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  moisCalendrier: { color: colors.text, fontSize: 16, fontWeight: '600', textTransform: 'capitalize' },
  grilleCalendrier: { flexDirection: 'row', flexWrap: 'wrap' },
  nomJourCalendrier: { width: '14.2857%', height: 34, textAlign: 'center', textAlignVertical: 'center', color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  celluleJour: { width: '14.2857%', height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21 },
  celluleJourActive: { backgroundColor: colors.primary },
  texteJour: { color: colors.text, fontSize: 14 },
  texteJourActive: { color: colors.surface, fontWeight: 'bold' },
  boutonFermerCalendrier: { alignSelf: 'flex-end', marginTop: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  texteFermerCalendrier: { color: colors.primary, fontWeight: 'bold' },
  choixMembres: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  puceMembre: { borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  puceMembreActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  textePuce: { color: colors.textMuted, fontSize: 13 },
  textePuceActive: { color: colors.primary, fontWeight: '600' },
  aide: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginBottom: spacing.md },
  erreur: { color: colors.danger, fontSize: 13, marginBottom: spacing.sm },
  actionsFormulaire: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.xs },
  boutonSecondaire: { borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusSm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  texteSecondaire: { color: colors.textMuted, fontWeight: '600' },
  boutonPrincipal: { backgroundColor: colors.primary, borderRadius: spacing.radiusSm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  texteBouton: { color: colors.surface, fontWeight: 'bold' },
  filtres: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  filtre: { borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.surface },
  filtreActif: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  texteFiltre: { color: colors.textMuted, fontSize: 13 },
  texteFiltreActif: { color: colors.primary, fontWeight: 'bold' },
  vide: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: spacing.radiusMd, padding: spacing.lg, marginTop: spacing.xs },
  titreVide: { color: colors.text, fontSize: 15, fontWeight: '600', marginTop: spacing.sm, marginBottom: spacing.xs, textAlign: 'center' },
  tacheCarte: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: spacing.radiusMd, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, marginBottom: spacing.sm },
  boutonEtat: { padding: spacing.xs, marginRight: spacing.xs },
  infosTache: { flex: 1, paddingVertical: spacing.xs },
  titreTache: { color: colors.text, fontSize: 15, fontWeight: '600' },
  tacheTerminee: { color: colors.textMuted, textDecorationLine: 'line-through' },
  metaTache: { color: colors.textMuted, fontSize: 11, marginTop: spacing.xs },
  boutonIcone: { padding: spacing.sm },
});
