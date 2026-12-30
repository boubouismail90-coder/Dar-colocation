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
            <Ionicons name="leaf" size={27} color={colors.surface} />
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
            <Ionicons name="arrow-forward" size={19} color={colors.surface} />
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
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  marque: { alignItems: 'center', marginBottom: spacing.lg },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    ...shadows.button,
  },
  nomMarque: { fontSize: 32, fontWeight: '800', color: colors.primary, letterSpacing: 0.8 },
  accroche: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  carte: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radiusXl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  titre: { fontSize: 24, fontWeight: '800', color: colors.text, textAlign: 'center', letterSpacing: -0.3 },
  sousTitre: { fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center', marginTop: spacing.xs, marginBottom: spacing.lg },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  champLigne: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  input: { flex: 1, minWidth: 0, paddingVertical: spacing.sm, color: colors.text, fontSize: 15 },
  bouton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: 15,
    marginTop: spacing.xs,
    ...shadows.button,
  },
  texteBouton: { color: colors.surface, fontSize: 15, fontWeight: '700', letterSpacing: 0.2 },
  erreurBoite: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center', backgroundColor: colors.dangerSoft, padding: spacing.sm, borderRadius: 12, marginBottom: spacing.md },
  erreur: { flex: 1, color: colors.danger, fontSize: 13 },
  separateur: { height: 1, backgroundColor: colors.border, marginTop: spacing.lg, marginBottom: spacing.md },
  lienContainer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
  lienTexte: { fontSize: 14, color: colors.textMuted },
  lienGras: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  pied: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: spacing.lg },
});
