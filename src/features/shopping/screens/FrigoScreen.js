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
import { ajouterProduitFrigo, supprimerProduitFrigo } from '../shoppingSlice';
import { colors } from '../../../theme/colors';
import { shadows, spacing } from '../../../theme/spacing';

const FRIGO_VIDE = [];

// Calcule le nombre de jours restants avant la date de péremption
function joursRestants(datePeremption) {
  const aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);

  const date = new Date(`${datePeremption}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;

  const difference = date.getTime() - aujourdhui.getTime();
  return Math.round(difference / (1000 * 60 * 60 * 24));
}

// Choisit la couleur et le texte selon les règles du thème
function infosAlerte(datePeremption) {
  const jours = joursRestants(datePeremption);

  if (jours === null) {
    return { couleur: colors.textMuted, texte: 'Date invalide' };
  }
  if (jours < 0) {
    return { couleur: colors.danger, texte: 'Périmé' };
  }
  if (jours <= 3) {
    return {
      couleur: colors.warning,
      texte: jours === 0 ? "Expire aujourd'hui" : `Expire dans ${jours} jour(s)`,
    };
  }
  return { couleur: colors.success, texte: `Encore ${jours} jour(s)` };
}

function dateValide(texte) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
  const date = new Date(`${texte}T00:00:00`);
  return !Number.isNaN(date.getTime());
}

export default function FrigoScreen() {
  const dispatch = useDispatch();
  const produits = useSelector((state) => state.shopping?.frigo ?? FRIGO_VIDE);

  const [nom, setNom] = useState('');
  const [quantite, setQuantite] = useState('1');
  const [datePeremption, setDatePeremption] = useState('');
  const [erreur, setErreur] = useState('');

  const produitsTries = [...produits].sort((a, b) =>
    a.datePeremption.localeCompare(b.datePeremption)
  );

  const handleAjouter = () => {
    const nomPropre = nom.trim();
    const quantiteNombre = Number(quantite);
    const datePropre = datePeremption.trim();

    if (!nomPropre) {
      setErreur('Veuillez entrer le nom du produit.');
      return;
    }
    if (!Number.isFinite(quantiteNombre) || quantiteNombre <= 0) {
      setErreur('La quantité doit être un nombre supérieur à 0.');
      return;
    }
    if (!dateValide(datePropre)) {
      setErreur('La date doit être au format AAAA-MM-JJ, ex. 2026-12-31.');
      return;
    }

    setErreur('');
    dispatch(
      ajouterProduitFrigo({
        id: Date.now().toString(),
        nom: nomPropre,
        quantite: quantiteNombre,
        datePeremption: datePropre,
        dateAjout: new Date().toISOString(),
      })
    );
    setNom('');
    setQuantite('1');
    setDatePeremption('');
  };

  const handleSupprimer = (produit) => {
    Alert.alert('Supprimer', `Retirer « ${produit.nom} » du frigo ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => dispatch(supprimerProduitFrigo(produit.id)),
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.titre}>Frigo</Text>
      <Text style={styles.sousTitre}>
        Vert : plus de 3 jours · Orange : 3 jours ou moins · Rouge : périmé
      </Text>

      <View style={styles.carte}>
        <TextInput
          style={styles.input}
          placeholder="Ex. Yaourt, poulet, fromage..."
          placeholderTextColor={colors.textMuted}
          value={nom}
          onChangeText={setNom}
        />
        <TextInput
          style={styles.input}
          placeholder="Quantité"
          placeholderTextColor={colors.textMuted}
          value={quantite}
          onChangeText={setQuantite}
          keyboardType="numeric"
        />
        <TextInput
          style={styles.input}
          placeholder="Date de péremption AAAA-MM-JJ"
          placeholderTextColor={colors.textMuted}
          value={datePeremption}
          onChangeText={setDatePeremption}
        />
        {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
        <TouchableOpacity style={styles.bouton} onPress={handleAjouter}>
          <Text style={styles.texteBouton}>Ajouter au frigo</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={produitsTries}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.liste}
        ListEmptyComponent={
          <Text style={styles.vide}>
            Le frigo est vide. Ajoute un produit avec sa date de péremption.
          </Text>
        }
        renderItem={({ item }) => {
          const alerte = infosAlerte(item.datePeremption);

          return (
            <View style={styles.produit}>
              <View style={styles.produitTexte}>
                <Text style={styles.produitNom}>{item.nom}</Text>
                <Text style={styles.produitDetail}>
                  Qté {item.quantite} · péremption {item.datePeremption}
                </Text>
                <Text style={[styles.alerte, { color: alerte.couleur }]}>
                  {alerte.texte}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => handleSupprimer(item)}
                hitSlop={spacing.sm}
              >
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, width: '100%', maxWidth: 700, alignSelf: 'center', backgroundColor: colors.background, padding: spacing.md },
  titre: { fontSize: 28, fontWeight: '900', color: colors.text, letterSpacing: -0.8 },

  sousTitre: { fontSize: 13, lineHeight: 19, color: colors.textMuted, marginTop: 2, marginBottom: 12 },
  carte: { backgroundColor: colors.surface, borderRadius: spacing.radiusLg, padding: spacing.md, marginBottom: spacing.md, ...shadows.card },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, color: colors.text, fontSize: 15, minHeight: 50, marginBottom: spacing.sm },
  erreur: { color: colors.danger, fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  bouton: { backgroundColor: colors.accent, borderRadius: spacing.radiusFull, minHeight: 50, alignItems: 'center', justifyContent: 'center', ...shadows.button },
  texteBouton: { color: colors.primaryDark, fontSize: 15, fontWeight: '800' },
  liste: { paddingBottom: spacing.lg },
  produit: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: spacing.radiusMd, padding: spacing.md, marginBottom: 6, ...shadows.card },
  produitTexte: { flex: 1, marginRight: spacing.sm },
  produitNom: { fontSize: 16, fontWeight: '700', color: colors.text },
  produitDetail: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  alerte: { alignSelf: 'flex-start', overflow: 'hidden', backgroundColor: colors.surfaceAlt, borderRadius: spacing.radiusFull, paddingHorizontal: 12, paddingVertical: spacing.xs, fontSize: 13, fontWeight: '800', marginTop: spacing.sm },
  vide: { textAlign: 'center', color: colors.textMuted, lineHeight: 20, marginTop: spacing.lg },
});
