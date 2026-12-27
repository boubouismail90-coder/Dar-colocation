import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { inscrire } from '../authSlice';
import { inscrireAvecApi } from '../../../services/authApi';
import AuthShell, { AUTH_COMPACT_LIMIT, AUTH_LARGE_BREAKPOINT } from '../components/AuthShell';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { shadows } from '../../../theme/shadows';

export default function InscriptionScreen({ navigation }) {
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const estCompact = width >= AUTH_LARGE_BREAKPOINT && width < AUTH_COMPACT_LIMIT;
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [motDePasseVisible, setMotDePasseVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [champActif, setChampActif] = useState(null);
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  const handleInscription = async () => {
    const nomPropre = nom.trim();
    const emailPropre = email.trim().toLowerCase();

    if (!nomPropre || !emailPropre || !motDePasse || !confirmation) {
      setErreur('Veuillez remplir tous les champs.');
      return;
    }
    if (motDePasse.length < 8) {
      setErreur('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (motDePasse !== confirmation) {
      setErreur('Les mots de passe ne correspondent pas.');
      return;
    }

    setErreur('');
    setChargement(true);
    try {
      const resultat = await inscrireAvecApi({
        nom: nomPropre,
        email: emailPropre,
        motDePasse,
      });
      dispatch(inscrire(resultat));
    } catch (error) {
      setErreur(error.message || 'Impossible de créer le compte pour le moment.');
    } finally {
      setChargement(false);
    }
  };

  return (
    <AuthShell>
      <View style={[styles.cardTop, estCompact && styles.cardTopCompact]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Retour à la connexion"
          style={[styles.backButton, estCompact && styles.backButtonCompact]}
          onPress={() => navigation?.navigate('Connexion')}
        >
          <Ionicons name="arrow-back" size={estCompact ? 17 : 20} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.stepLabel, estCompact && styles.stepLabelCompact]}>Inscription</Text>
      </View>

      <View style={[styles.accent, estCompact && styles.accentCompact]} />
      <Text style={[styles.title, estCompact && styles.titleCompact]}>Créer un compte</Text>
      <Text style={[styles.subtitle, estCompact && styles.subtitleCompact]}>Rejoins ou crée ta colocation sur Dar</Text>

      {erreur ? (
        <View style={styles.errorBox} accessibilityRole="alert">
          <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
          <Text style={styles.errorText}>{erreur}</Text>
        </View>
      ) : null}

      <View style={[styles.labelRow, estCompact && styles.labelRowCompact]}>
        <Ionicons name="person-outline" size={estCompact ? 15 : 18} color={colors.text} />
        <Text style={[styles.label, estCompact && styles.labelCompact]}>Nom complet</Text>
      </View>
      <View style={[styles.inputShell, estCompact && styles.inputShellCompact, champActif === 'nom' && styles.inputShellActive]}>
        <Ionicons
          name="person-outline"
          size={estCompact ? 16 : 20}
          color={champActif === 'nom' ? colors.primary : colors.textMuted}
        />
        <TextInput
          style={[styles.input, estCompact && styles.inputCompact]}
          placeholder="Ex. Ismail Boubou"
          placeholderTextColor={colors.textMuted}
          value={nom}
          onChangeText={setNom}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          onFocus={() => setChampActif('nom')}
          onBlur={() => setChampActif(null)}
        />
      </View>

      <View style={[styles.labelRow, estCompact && styles.labelRowCompact]}>
        <Ionicons name="mail-outline" size={estCompact ? 15 : 18} color={colors.text} />
        <Text style={[styles.label, estCompact && styles.labelCompact]}>Adresse e-mail</Text>
      </View>
      <View style={[styles.inputShell, estCompact && styles.inputShellCompact, champActif === 'email' && styles.inputShellActive]}>
        <Ionicons
          name="mail-outline"
          size={estCompact ? 16 : 20}
          color={champActif === 'email' ? colors.primary : colors.textMuted}
        />
        <TextInput
          style={[styles.input, estCompact && styles.inputCompact]}
          placeholder="exemple@email.com"
          placeholderTextColor={colors.textMuted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onFocus={() => setChampActif('email')}
          onBlur={() => setChampActif(null)}
        />
      </View>

      <View style={[styles.labelRow, estCompact && styles.labelRowCompact]}>
        <Ionicons name="lock-closed-outline" size={estCompact ? 15 : 18} color={colors.text} />
        <Text style={[styles.label, estCompact && styles.labelCompact]}>Mot de passe</Text>
      </View>
      <View style={[styles.inputShell, estCompact && styles.inputShellCompact, champActif === 'motDePasse' && styles.inputShellActive]}>
        <Ionicons
          name="lock-closed-outline"
          size={estCompact ? 16 : 20}
          color={champActif === 'motDePasse' ? colors.primary : colors.textMuted}
        />
        <TextInput
          style={[styles.input, estCompact && styles.inputCompact]}
          placeholder="8 caractères minimum"
          placeholderTextColor={colors.textMuted}
          value={motDePasse}
          onChangeText={setMotDePasse}
          secureTextEntry={!motDePasseVisible}
          autoCapitalize="none"
          textContentType="newPassword"
          returnKeyType="next"
          onFocus={() => setChampActif('motDePasse')}
          onBlur={() => setChampActif(null)}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={motDePasseVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          style={[styles.passwordToggle, estCompact && styles.passwordToggleCompact]}
          onPress={() => setMotDePasseVisible((visible) => !visible)}
          hitSlop={spacing.sm}
        >
          <Ionicons name={motDePasseVisible ? 'eye-off-outline' : 'eye-outline'} size={estCompact ? 17 : 21} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={[styles.labelRow, estCompact && styles.labelRowCompact]}>
        <Ionicons name="lock-closed-outline" size={estCompact ? 15 : 18} color={colors.text} />
        <Text style={[styles.label, estCompact && styles.labelCompact]}>Confirmer le mot de passe</Text>
      </View>
      <View style={[styles.inputShell, estCompact && styles.inputShellCompact, champActif === 'confirmation' && styles.inputShellActive]}>
        <Ionicons
          name="lock-closed-outline"
          size={estCompact ? 16 : 20}
          color={champActif === 'confirmation' ? colors.primary : colors.textMuted}
        />
        <TextInput
          style={[styles.input, estCompact && styles.inputCompact]}
          placeholder="Répète ton mot de passe"
          placeholderTextColor={colors.textMuted}
          value={confirmation}
          onChangeText={setConfirmation}
          secureTextEntry={!confirmationVisible}
          autoCapitalize="none"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={handleInscription}
          onFocus={() => setChampActif('confirmation')}
          onBlur={() => setChampActif(null)}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={confirmationVisible ? 'Masquer la confirmation' : 'Afficher la confirmation'}
          style={[styles.passwordToggle, estCompact && styles.passwordToggleCompact]}
          onPress={() => setConfirmationVisible((visible) => !visible)}
          hitSlop={spacing.sm}
        >
          <Ionicons name={confirmationVisible ? 'eye-off-outline' : 'eye-outline'} size={estCompact ? 17 : 21} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.button, estCompact && styles.buttonCompact, chargement && styles.buttonDisabled]}
        onPress={handleInscription}
        disabled={chargement}
        activeOpacity={0.86}
      >
        {chargement ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Text style={[styles.buttonText, estCompact && styles.buttonTextCompact]}>Créer mon compte</Text>
            <Ionicons name="arrow-forward" size={estCompact ? 16 : 20} color={colors.white} />
          </>
        )}
      </TouchableOpacity>

      <View style={[styles.registerRow, estCompact && styles.registerRowCompact]}>
        <Text style={[styles.registerText, estCompact && styles.registerTextCompact]}>Déjà un compte ?</Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation?.navigate('Connexion')}
          hitSlop={spacing.sm}
        >
          <Text style={[styles.registerLink, estCompact && styles.registerTextCompact]}>Se connecter</Text>
        </TouchableOpacity>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  stepLabel: {
    color: colors.textMuted,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  accent: {
    width: 64,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginBottom: 22,
  },
  title: {
    color: colors.text,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 8,
    marginBottom: 26,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: spacing.radiusMd,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: spacing.md,
  },
  errorText: { flex: 1, color: colors.danger, fontSize: 12.5, lineHeight: 18, marginLeft: 8 },
  labelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 9 },
  label: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 9,
  },
  inputShell: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  inputShellActive: { borderColor: colors.primary, backgroundColor: '#F7FAFF' },
  input: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontSize: 16,
    paddingVertical: 13,
    paddingLeft: 11,
  },
  passwordToggle: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    marginTop: 6,
    ...shadows.hero,
  },
  buttonDisabled: { opacity: 0.75 },
  buttonText: { color: colors.white, fontSize: 17, fontWeight: '700' },
  registerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    gap: 5,
  },
  registerText: { color: colors.textMuted, fontSize: 15 },
  registerLink: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  cardTopCompact: { marginBottom: 12 },
  backButtonCompact: { width: 34, height: 34, borderRadius: 10 },
  stepLabelCompact: { fontSize: 10 },
  accentCompact: { width: 44, height: 6, borderRadius: 3, marginBottom: 14 },
  titleCompact: { fontSize: 24, lineHeight: 30, letterSpacing: -0.5 },
  subtitleCompact: { fontSize: 13, lineHeight: 18, marginTop: 6, marginBottom: 16 },
  labelRowCompact: { marginBottom: 6 },
  labelCompact: { fontSize: 12.5, marginLeft: 7 },
  inputShellCompact: {
    minHeight: 46,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 13,
  },
  inputCompact: { fontSize: 13.5, paddingVertical: 10, paddingLeft: 9 },
  passwordToggleCompact: { minWidth: 28, minHeight: 28 },
  buttonCompact: { minHeight: 46, borderRadius: 10, gap: 8 },
  buttonTextCompact: { fontSize: 14.5 },
  registerRowCompact: { marginTop: 14, gap: 4 },
  registerTextCompact: { fontSize: 12.5 },
});
