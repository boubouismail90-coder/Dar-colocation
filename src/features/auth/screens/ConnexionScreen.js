import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { hydraterAuth, normaliserEmail } from '../authSlice';
import { ouvrirSession } from '../../../store/accountSession';
import { chargerSliceStrict } from '../../../store/storage';
import { colors } from '../../../theme/colors';
import { shadows, spacing } from '../../../theme/spacing';

const TABLEAU_VIDE = [];

function Champ({ icone, style, ...props }) {
  return (
    <View style={styles.champLigne}>
      <Ionicons name={icone} size={19} color={colors.textMuted} />
      <TextInput
        style={[styles.input, style]}
        placeholderTextColor={colors.textMuted}
        {...props}
      />
    </View>
  );
}

export default function ConnexionScreen({ navigation }) {
  const dispatch = useDispatch();
  const utilisateurs = useSelector(
    (state) => state.auth.utilisateurs ?? TABLEAU_VIDE
  );
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');

  const handleConnexion = async () => {
    const emailPropre = normaliserEmail(email);
    if (!emailPropre || !motDePasse.trim()) {
      setErreur('Veuillez remplir tous les champs.');
      return;
    }

    let utilisateursLocaux = utilisateurs;
    try {
      const authSauvegardee = await chargerSliceStrict('auth');
      const listeSauvegardee = Array.isArray(authSauvegardee?.utilisateurs)
        ? authSauvegardee.utilisateurs
        : [];
      const comptesParId = new Map();
      [...listeSauvegardee, ...utilisateurs].forEach((utilisateur) => {
        const cle = utilisateur.id || normaliserEmail(utilisateur.email);
        if (cle) comptesParId.set(cle, utilisateur);
      });
      utilisateursLocaux = Array.from(comptesParId.values());
      dispatch(hydraterAuth({ utilisateur: null, utilisateurs: utilisateursLocaux }));
    } catch (_erreurLecture) {
      setErreur('Impossible de lire les comptes enregistrés. Réessaie.');
      return;
    }

    const utilisateurTrouve = utilisateursLocaux.find(
      (u) => normaliserEmail(u.email) === emailPropre && u.motDePasse === motDePasse
    );
    if (!utilisateurTrouve) {
      setErreur('Email ou mot de passe incorrect.');
      return;
    }
    setErreur('');
    try {
      await dispatch(ouvrirSession(utilisateurTrouve));
    } catch (erreurSession) {
      setErreur(erreurSession.message || 'Impossible de charger les données du compte.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.marque}>
          <View style={styles.logo}>
            <Ionicons name="home" size={27} color={colors.primaryDark} />
          </View>
          <Text style={styles.nomMarque}>dar</Text>
          <Text style={styles.accroche}>La colocation, bien organisée.</Text>
        </View>

        <View style={styles.carte}>
          <Text style={styles.titre}>Heureux de te revoir</Text>
          <Text style={styles.sousTitre}>Connecte-toi à ton espace colocation.</Text>

          {erreur ? (
            <View style={styles.erreurBoite}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={styles.erreur}>{erreur}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Adresse e-mail</Text>
          <Champ
            icone="mail-outline"
            placeholder="exemple@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          <Text style={styles.label}>Mot de passe</Text>
          <Champ
            icone="lock-closed-outline"
            placeholder="Ton mot de passe"
            value={motDePasse}
            onChangeText={setMotDePasse}
            secureTextEntry
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={handleConnexion}
            returnKeyType="go"
          />

          <TouchableOpacity
            accessibilityRole="button"
            style={styles.bouton}
            onPress={handleConnexion}
            activeOpacity={0.85}
          >
            <Text style={styles.texteBouton}>Se connecter</Text>
            <Ionicons name="arrow-forward" size={19} color={colors.primaryDark} />
          </TouchableOpacity>

          <View style={styles.separateur} />
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.lienContainer}
            onPress={() => navigation?.navigate('Inscription')}
          >
            <Text style={styles.lienTexte}>Nouveau sur Dar ? </Text>
            <Text style={styles.lienGras}>Créer un compte</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.pied}>Un espace partagé, un quotidien plus simple.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  scrollContent: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: spacing.md, paddingTop: 64, paddingBottom: spacing.xl },
  marque: { marginBottom: spacing.lg, paddingHorizontal: spacing.sm },
  logo: { width: 60, height: 60, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md, ...shadows.button },
  nomMarque: { fontSize: 52, lineHeight: 56, fontWeight: '900', color: colors.white, letterSpacing: -2 },
  accroche: { color: colors.primaryLight, fontSize: 16, marginTop: spacing.xs },
  carte: { backgroundColor: colors.surface, borderRadius: spacing.radiusXl, padding: spacing.lg, ...shadows.card },
  titre: { fontSize: 22, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  sousTitre: { fontSize: 14, lineHeight: 20, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.lg },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 6 },
  champLigne: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md, marginBottom: spacing.md },
  input: { flex: 1, minWidth: 0, paddingVertical: spacing.sm, color: colors.text, fontSize: 15 },
  bouton: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.accent, borderRadius: spacing.radiusFull, marginTop: spacing.sm, ...shadows.button },
  texteBouton: { color: colors.primaryDark, fontSize: 16, fontWeight: '800' },
  erreurBoite: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', backgroundColor: colors.dangerSoft, paddingHorizontal: spacing.md, paddingVertical: 12, borderRadius: 14, marginBottom: spacing.md },
  erreur: { flex: 1, color: colors.danger, fontSize: 13, fontWeight: '600' },
  separateur: { height: 0, marginTop: spacing.md },
  lienContainer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', paddingVertical: spacing.sm },
  lienTexte: { fontSize: 14, color: colors.textMuted },
  lienGras: { color: colors.primary, fontSize: 14, fontWeight: '800' },
  pied: { color: colors.primaryLight, fontSize: 13, textAlign: 'center', marginTop: spacing.lg },
});
