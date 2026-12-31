import React, { useState } from 'react';
import {
  Alert,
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
import { shadows, spacing } from '../../../theme/spacing';

const FILTRES = [
  { id: 'toutes', titre: 'Toutes' },
  { id: 'aFaire', titre: 'À faire' },
  { id: 'terminees', titre: 'Terminées' },
];

const FORMULAIRE_VIDE = {
  titre: '',
  description: '',
  membreId: null,
  dateEcheance: '',
};

// Rend la date enregistrée (AAAA-MM-JJ) lisible dans le champ (JJ/MM/AAAA).
function datePourChamp(dateISO) {
  if (!dateISO) return '';
  const [annee, mois, jour] = dateISO.slice(0, 10).split('-');
  return `${jour}/${mois}/${annee}`;
}

// Convertit la date du champ en date ISO. undefined signifie que la date est invalide.
function datePourStockage(dateTexte) {
  if (!dateTexte.trim()) return null;
  const resultat = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dateTexte.trim());
  if (!resultat) return undefined;

  const jour = Number(resultat[1]);
  const mois = Number(resultat[2]);
  const annee = Number(resultat[3]);
  const date = new Date(annee, mois - 1, jour, 12);
  if (
    date.getFullYear() !== annee ||
    date.getMonth() !== mois - 1 ||
    date.getDate() !== jour
  ) {
    return undefined;
  }
  return `${annee}-${resultat[2]}-${resultat[1]}`;
}

// Choisit le colocataire suivant pour répartir les nouvelles tâches à tour de rôle.
function prochainMembreId(taches, membres) {
  if (membres.length === 0) return null;
  const derniereTache = [...taches].reverse().find((tache) =>
    membres.some((membre) => membre.id === tache.membreId)
  );
  const index = membres.findIndex((membre) => membre.id === derniereTache?.membreId);
  return membres[(index + 1) % membres.length].id;
}

function afficherDate(date) {
  if (!date) return 'Sans échéance';
  return datePourChamp(date);
}

export default function MenageScreen() {
  const dispatch = useDispatch();
  const taches = useSelector((state) => state.chores.taches);
  const membres = useSelector((state) => state.group.groupe?.membres ?? []);

  const [filtre, setFiltre] = useState('toutes');
  const [formulaireVisible, setFormulaireVisible] = useState(false);
  const [idEnEdition, setIdEnEdition] = useState(null);
  const [formulaire, setFormulaire] = useState(FORMULAIRE_VIDE);
  const [erreur, setErreur] = useState('');

  const tachesFiltrees = taches.filter((tache) => {
    if (filtre === 'aFaire') return !tache.terminee;
    if (filtre === 'terminees') return tache.terminee;
    return true;
  });
  const nombreATerminer = taches.filter((tache) => !tache.terminee).length;
  const nombreTerminees = taches.length - nombreATerminer;

  const changerChamp = (champ, valeur) => {
    setFormulaire((precedent) => ({ ...precedent, [champ]: valeur }));
    setErreur('');
  };

  const ouvrirNouvelleTache = () => {
    setIdEnEdition(null);
    setFormulaire({ ...FORMULAIRE_VIDE, membreId: prochainMembreId(taches, membres) });
    setErreur('');
    setFormulaireVisible(true);
  };

  const ouvrirModification = (tache) => {
    setIdEnEdition(tache.id);
    setFormulaire({
      titre: tache.titre,
      description: tache.description || '',
      membreId: tache.membreId,
      dateEcheance: datePourChamp(tache.dateEcheance),
    });
    setErreur('');
    setFormulaireVisible(true);
  };

  const fermerFormulaire = () => {
    setFormulaireVisible(false);
    setIdEnEdition(null);
    setFormulaire(FORMULAIRE_VIDE);
    setErreur('');
  };

  const enregistrerTache = () => {
    const titre = formulaire.titre.trim();
    const dateEcheance = datePourStockage(formulaire.dateEcheance);

    if (!titre) return setErreur('Le titre de la tâche est obligatoire.');
    if (membres.length === 0) return setErreur('Ajoute d’abord un membre dans Groupe.');
    if (!formulaire.membreId) return setErreur('Choisis le membre responsable.');
    if (dateEcheance === undefined) {
      return setErreur('Écris une date valide au format JJ/MM/AAAA.');
    }

    const donnees = {
      titre,
      description: formulaire.description.trim(),
      membreId: formulaire.membreId,
      dateEcheance,
    };

    if (idEnEdition) {
      dispatch(modifierTache({ ...donnees, id: idEnEdition }));
    } else {
      dispatch(ajouterTache({ ...donnees, id: Date.now().toString() }));
    }
    fermerFormulaire();
  };

  const ouvrirDetails = (tache) => {
    const membre = membres.find((item) => item.id === tache.membreId);
    Alert.alert(
      tache.titre,
      `${tache.description || 'Aucune description.'}\n\nResponsable : ${membre?.nom || 'Membre indisponible'}\nÉchéance : ${afficherDate(tache.dateEcheance)}`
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

  return (
    <ScrollView style={styles.ecran} contentContainerStyle={styles.contenu}>
      <View style={styles.entete}>
        <View style={styles.enteteTexte}>
          <Text style={styles.titrePage}>Ménage</Text>
          <Text style={styles.sousTitre}>Les tâches de la colocation, au même endroit.</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={formulaireVisible ? 'Fermer le formulaire' : 'Ajouter une tâche'}
          style={styles.boutonRond}
          onPress={formulaireVisible ? fermerFormulaire : ouvrirNouvelleTache}
        >
          <Ionicons name={formulaireVisible ? 'close' : 'add'} size={25} color={colors.primaryDark} />
        </TouchableOpacity>
      </View>

      <View style={styles.resume}>
        <View style={styles.resumeItem}>
          <Text style={styles.resumeNombre}>{nombreATerminer}</Text>
          <Text style={styles.resumeLibelle}>À faire</Text>
        </View>
        <View style={styles.separateur} />
        <View style={styles.resumeItem}>
          <Text style={styles.resumeNombre}>{nombreTerminees}</Text>
          <Text style={styles.resumeLibelle}>Terminées</Text>
        </View>
      </View>

      {formulaireVisible ? (
        <View style={styles.carte}>
          <Text style={styles.titreCarte}>{idEnEdition ? 'Modifier la tâche' : 'Nouvelle tâche'}</Text>

          <Text style={styles.label}>Titre</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex. Nettoyer la cuisine"
            placeholderTextColor={colors.textMuted}
            value={formulaire.titre}
            onChangeText={(valeur) => changerChamp('titre', valeur)}
          />

          <Text style={styles.label}>Description (facultative)</Text>
          <TextInput
            style={[styles.input, styles.inputDescription]}
            placeholder="Ajouter un détail"
            placeholderTextColor={colors.textMuted}
            value={formulaire.description}
            onChangeText={(valeur) => changerChamp('description', valeur)}
            multiline
          />

          <Text style={styles.label}>Responsable</Text>
          {membres.length === 0 ? (
            <Text style={styles.aide}>Ajoute d’abord les colocataires dans l’onglet Groupe.</Text>
          ) : (
            <View style={styles.listeMembres}>
              {membres.map((membre) => {
                const selectionne = formulaire.membreId === membre.id;
                return (
                  <TouchableOpacity
                    key={membre.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: selectionne }}
                    style={[styles.puceMembre, selectionne && styles.puceActive]}
                    onPress={() => changerChamp('membreId', membre.id)}
                  >
                    <Text style={[styles.textePuce, selectionne && styles.textePuceActive]}>
                      {membre.nom}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <Text style={styles.label}>Date limite (facultative)</Text>
          <TextInput
            style={styles.input}
            placeholder="JJ/MM/AAAA"
            placeholderTextColor={colors.textMuted}
            value={formulaire.dateEcheance}
            onChangeText={(valeur) => changerChamp('dateEcheance', valeur)}
            maxLength={10}
          />
          <Text style={styles.aide}>Exemple : 25/12/2026. Laisse vide si aucune date n’est prévue.</Text>

          {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
          <View style={styles.actionsFormulaire}>
            <TouchableOpacity style={styles.boutonSecondaire} onPress={fermerFormulaire}>
              <Text style={styles.texteSecondaire}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.boutonPrincipal} onPress={enregistrerTache}>
              <Text style={styles.texteBouton}>{idEnEdition ? 'Enregistrer' : 'Ajouter la tâche'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <View style={styles.filtres}>
        {FILTRES.map((item) => {
          const actif = filtre === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected: actif }}
              style={[styles.filtre, actif && styles.filtreActif]}
              onPress={() => setFiltre(item.id)}
            >
              <Text style={[styles.texteFiltre, actif && styles.texteFiltreActif]}>
                {item.titre}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {tachesFiltrees.length === 0 ? (
        <View style={styles.vide}>
          <Ionicons name="checkmark-done-outline" size={25} color={colors.primary} />
          <Text style={styles.texteVide}>Aucune tâche dans cette liste.</Text>
        </View>
      ) : (
        tachesFiltrees.map((tache) => {
          const membre = membres.find((item) => item.id === tache.membreId);
          return (
            <View key={tache.id} style={styles.tache}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={tache.terminee ? `Rouvrir ${tache.titre}` : `Terminer ${tache.titre}`}
                style={styles.boutonEtat}
                onPress={() => dispatch(tache.terminee ? reouvrirTache(tache.id) : validerTache(tache.id))}
              >
                <Ionicons
                  name={tache.terminee ? 'checkmark-circle' : 'ellipse-outline'}
                  size={24}
                  color={tache.terminee ? colors.success : colors.primary}
                />
              </TouchableOpacity>
              <TouchableOpacity style={styles.infosTache} onPress={() => ouvrirDetails(tache)}>
                <Text style={[styles.titreTache, tache.terminee && styles.tacheTerminee]}>
                  {tache.titre}
                </Text>
                <Text style={styles.metaTache}>
                  {membre?.nom || 'Membre indisponible'} · {afficherDate(tache.dateEcheance)}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Modifier ${tache.titre}`}
                style={styles.boutonAction}
                onPress={() => ouvrirModification(tache)}
              >
                <Ionicons name="create-outline" size={19} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Supprimer ${tache.titre}`}
                style={styles.boutonAction}
                onPress={() => confirmerSuppression(tache)}
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </TouchableOpacity>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.background },
  contenu: { width: '100%', maxWidth: 700, alignSelf: 'center', padding: spacing.md, paddingBottom: spacing.xl },
  entete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  enteteTexte: { flex: 1 },
  titrePage: { color: colors.text, fontSize: 28, fontWeight: '900', letterSpacing: -0.8 },
  sousTitre: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  boutonRond: { width: 52, height: 52, borderRadius: spacing.radiusFull, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', ...shadows.button },
  resume: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: spacing.radiusLg, padding: 20, marginBottom: spacing.md, ...shadows.button },
  resumeItem: { flex: 1, paddingHorizontal: spacing.xs },
  resumeNombre: { color: colors.accent, fontSize: 40, lineHeight: 44, fontWeight: '900', letterSpacing: -1.5 },
  resumeLibelle: { color: colors.white, fontSize: 14, fontWeight: '600' },
  separateur: { width: 1, height: 44, backgroundColor: 'rgba(255,255,255,0.25)', marginRight: spacing.md },
  carte: { backgroundColor: colors.surface, borderRadius: spacing.radiusLg, padding: 20, marginBottom: spacing.md, ...shadows.card },
  titreCarte: { color: colors.text, fontSize: 20, fontWeight: '900', letterSpacing: -0.4, marginBottom: spacing.md },
  label: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, color: colors.text, fontSize: 15, minHeight: 50, marginBottom: spacing.md },
  inputDescription: { minHeight: 76, textAlignVertical: 'top' },
  listeMembres: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  puceMembre: { backgroundColor: colors.surfaceAlt, borderRadius: spacing.radiusFull, paddingHorizontal: spacing.md, paddingVertical: 10 },
  puceActive: { backgroundColor: colors.primary },
  textePuce: { color: colors.text, fontSize: 14, fontWeight: '600' },
  textePuceActive: { color: colors.white },
  aide: { color: colors.textMuted, fontSize: 12, marginTop: -spacing.sm, marginBottom: spacing.md },
  erreur: { color: colors.danger, fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  actionsFormulaire: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  boutonSecondaire: { minHeight: 50, justifyContent: 'center', borderRadius: spacing.radiusFull, backgroundColor: colors.primaryLight, paddingHorizontal: 20 },
  texteSecondaire: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  boutonPrincipal: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: spacing.radiusFull, paddingHorizontal: spacing.md, ...shadows.button },
  texteBouton: { color: colors.white, fontSize: 15, fontWeight: '800' },
  filtres: { flexDirection: 'row', backgroundColor: colors.border, borderRadius: spacing.radiusFull, padding: spacing.xs, marginBottom: 12 },
  filtre: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: spacing.radiusFull },
  filtreActif: { backgroundColor: colors.surface },
  texteFiltre: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  texteFiltreActif: { color: colors.primary, fontWeight: '800' },
  vide: { alignItems: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, borderRadius: spacing.radiusMd, padding: spacing.xl },
  texteVide: { color: colors.textMuted, fontSize: 14, marginTop: spacing.sm },
  tache: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: spacing.radiusMd, paddingVertical: 10, paddingHorizontal: spacing.sm, marginBottom: 6, ...shadows.card },
  boutonEtat: { padding: spacing.sm, marginRight: spacing.xs },
  infosTache: { flex: 1, paddingVertical: spacing.xs },
  titreTache: { color: colors.text, fontSize: 16, fontWeight: '700' },
  tacheTerminee: { color: colors.textMuted, fontWeight: '500', textDecorationLine: 'line-through' },
  metaTache: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  boutonAction: { padding: 10 },
});
