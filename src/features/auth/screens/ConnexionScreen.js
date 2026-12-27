import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { connecter } from '../authSlice';
import { connecterAvecApi } from '../../../services/authApi';
import { sauvegarderSlice } from '../../../store/storage';
import AuthShell, { AUTH_COMPACT_LIMIT, AUTH_LARGE_BREAKPOINT } from '../components/AuthShell';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { shadows } from '../../../theme/shadows';

const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ConnexionScreen({ navigation }) {
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const estLarge = width >= AUTH_LARGE_BREAKPOINT;
  const estCompact = estLarge && width < AUTH_COMPACT_LIMIT;
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [motDePasseVisible, setMotDePasseVisible] = useState(false);
  const [seSouvenir, setSeSouvenir] = useState(true);
  const [champActif, setChampActif] = useState(null);
  const [erreur, setErreur] = useState('');
  const [info, setInfo] = useState('');
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = 'fr';
      document.documentElement.dir = 'ltr';
    }
  }, []);

  const emailValide = EMAIL_VALIDE.test(email.trim());

  const handleConnexion = async () => {
    const emailPropre = email.trim().toLowerCase();
    if (!emailPropre || !motDePasse.trim()) {
      setErreur('Veuillez renseigner votre e-mail et votre mot de passe.');
      return;
    }

    setErreur('');
    setInfo('');
    setChargement(true);
    try {
      const resultat = await connecterAvecApi({ email: emailPropre, motDePasse });
      dispatch(connecter(resultat));
      if (!seSouvenir) {
        await sauvegarderSlice('auth', { utilisateur: null, token: null });
      }
    } catch (error) {
      setErreur(error.message || 'Connexion impossible pour le moment.');
    } finally {
      setChargement(false);
    }
  };

  const handleMotDePasseOublie = () => {
    setErreur('');
    setInfo(
      "La réinitialisation en ligne n'est pas disponible : contactez l'administrateur de votre colocation pour retrouver l'accès à votre compte."
    );
  };

  const handleGoogle = () => {
    setErreur('');
    setInfo(
      "La connexion avec Google n'est pas encore disponible. Utilisez votre adresse e-mail et votre mot de passe."
    );
  };

  return (
    <AuthShell>
      <View style={[styles.accent, estCompact && styles.accentCompact]} />
      <Text style={[styles.title, !estLarge && styles.titleMobile, estCompact && styles.titleCompact]}>
        Content de te revoir <Text style={styles.wave}>👋</Text>
      </Text>
      <Text style={[styles.subtitle, estCompact && styles.subtitleCompact]}>
        Connecte-toi pour retrouver ta colocation.
      </Text>

      {erreur ? (
        <View style={styles.errorBox} accessibilityRole="alert">
          <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
          <Text style={styles.errorText}>{erreur}</Text>
        </View>
      ) : null}

      {info ? (
        <View style={styles.infoBox} accessibilityRole="alert">
          <Ionicons name="information-circle-outline" size={17} color={colors.primary} />
          <Text style={styles.infoText}>{info}</Text>
        </View>
      ) : null}

      <View style={[styles.labelRow, estCompact && styles.labelRowCompact]}>
        <Ionicons name="mail-outline" size={estCompact ? 15 : 18} color={colors.text} />
        <Text style={[styles.label, estCompact && styles.labelCompact]}>Adresse e-mail</Text>
      </View>
      <View
        style={[
          styles.inputShell,
          estCompact && styles.inputShellCompact,
          champActif === 'email' && styles.inputShellActive,
          emailValide && styles.inputShellValid,
        ]}
      >
        <Ionicons
          name="mail-outline"
          size={estCompact ? 16 : 20}
          color={emailValide ? colors.text : colors.textMuted}
        />
        <TextInput
          style={[styles.input, estCompact && styles.inputCompact]}
          placeholder="exemple@email.com"
          placeholderTextColor={colors.textMuted}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setErreur('');
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onFocus={() => setChampActif('email')}
          onBlur={() => setChampActif(null)}
        />
        {emailValide ? (
          <Ionicons
            name="checkmark-circle"
            size={estCompact ? 18 : 22}
            color="#22C55E"
            accessibilityLabel="Adresse e-mail valide"
          />
        ) : null}
      </View>

      <View style={[styles.labelRow, estCompact && styles.labelRowCompact]}>
        <Ionicons name="lock-closed-outline" size={estCompact ? 15 : 18} color={colors.text} />
        <Text style={[styles.label, estCompact && styles.labelCompact]}>Mot de passe</Text>
      </View>
      <View
        style={[
          styles.inputShell,
          estCompact && styles.inputShellCompact,
          champActif === 'motDePasse' && styles.inputShellActive,
        ]}
      >
        <Ionicons
          name="lock-closed-outline"
          size={estCompact ? 16 : 20}
          color={champActif === 'motDePasse' ? colors.primary : colors.textMuted}
        />
        <TextInput
          style={[styles.input, estCompact && styles.inputCompact]}
          placeholder="Ton mot de passe"
          placeholderTextColor={colors.textMuted}
          value={motDePasse}
          onChangeText={(value) => {
            setMotDePasse(value);
            setErreur('');
          }}
          secureTextEntry={!motDePasseVisible}
          autoCapitalize="none"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={handleConnexion}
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
          <Ionicons
            name={motDePasseVisible ? 'eye-off-outline' : 'eye-outline'}
            size={estCompact ? 17 : 21}
            color={colors.textMuted}
          />
        </TouchableOpacity>
      </View>

      <View style={[styles.optionsRow, estCompact && styles.optionsRowCompact]}>
        <TouchableOpacity
          accessibilityRole="checkbox"
          accessibilityState={{ checked: seSouvenir }}
          accessibilityLabel="Se souvenir de moi"
          style={styles.remember}
          onPress={() => setSeSouvenir((valeur) => !valeur)}
          hitSlop={spacing.sm}
        >
          <View style={[styles.checkbox, seSouvenir && styles.checkboxChecked, estCompact && styles.checkboxCompact]}>
            {seSouvenir ? <Ionicons name="checkmark" size={estCompact ? 12 : 15} color={colors.white} /> : null}
          </View>
          <Text
            style={[
              styles.rememberText,
              !estLarge && styles.optionTextMobile,
              estCompact && styles.optionTextCompact,
            ]}
          >
            Se souvenir de moi
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={handleMotDePasseOublie}
          hitSlop={spacing.sm}
        >
          <Text
            style={[
              styles.forgotLink,
              !estLarge && styles.optionTextMobile,
              estCompact && styles.optionTextCompact,
            ]}
          >
            Mot de passe oublié ?
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.button, estCompact && styles.buttonCompact, chargement && styles.buttonDisabled]}
        onPress={handleConnexion}
        disabled={chargement}
        activeOpacity={0.86}
      >
        {chargement ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Text style={[styles.buttonText, estCompact && styles.buttonTextCompact]}>Se connecter</Text>
            <Ionicons name="arrow-forward" size={estCompact ? 16 : 20} color={colors.white} />
          </>
        )}
      </TouchableOpacity>

      <View style={[styles.divider, estCompact && styles.dividerCompact]}>
        <View style={styles.dividerLine} />
        <Text style={[styles.dividerText, estCompact && styles.dividerTextCompact]}>Ou</Text>
        <View style={styles.dividerLine} />
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.googleButton, estCompact && styles.googleButtonCompact]}
        onPress={handleGoogle}
        activeOpacity={0.86}
      >
        <Ionicons name="logo-google" size={estCompact ? 16 : 20} color="#4285F4" />
        <Text style={[styles.googleText, estCompact && styles.googleTextCompact]}>Continuer avec Google</Text>
      </TouchableOpacity>

      <View style={[styles.registerRow, estCompact && styles.registerRowCompact]}>
        <Text style={[styles.registerText, estCompact && styles.registerTextCompact]}>Pas encore de compte ?</Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation?.navigate('Inscription')}
          hitSlop={spacing.sm}
        >
          <Text style={[styles.registerLink, estCompact && styles.registerTextCompact]}>S’inscrire</Text>
        </TouchableOpacity>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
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
  wave: { fontWeight: '400' },
  titleMobile: { fontSize: 25, lineHeight: 32 },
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
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderRadius: spacing.radiusMd,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: spacing.md,
  },
  infoText: { flex: 1, color: colors.text, fontSize: 12.5, lineHeight: 18, marginLeft: 8 },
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
    marginBottom: 20,
  },
  inputShellActive: { borderColor: colors.primary, backgroundColor: '#F7FAFF' },
  inputShellValid: { borderColor: colors.primary, backgroundColor: '#EDF4FF' },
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
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: -2,
    marginBottom: 24,
  },
  remember: { flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    marginRight: 9,
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  rememberText: { color: colors.text, fontSize: 15, fontWeight: '500' },
  forgotLink: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  optionTextMobile: { fontSize: 14 },
  button: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    ...shadows.hero,
  },
  buttonDisabled: { opacity: 0.75 },
  buttonText: { color: colors.white, fontSize: 17, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 22 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { color: colors.textMuted, fontSize: 14, marginHorizontal: 14 },
  googleButton: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 14,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  googleText: { color: colors.text, fontSize: 16, fontWeight: '700' },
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
  optionsRowCompact: { gap: 6, marginBottom: 14 },
  checkboxCompact: { width: 19, height: 19, borderRadius: 5, marginRight: 6 },
  optionTextCompact: { fontSize: 12.5 },
  buttonCompact: { minHeight: 46, borderRadius: 10, gap: 8 },
  buttonTextCompact: { fontSize: 14.5 },
  dividerCompact: { marginVertical: 14 },
  dividerTextCompact: { fontSize: 12.5, marginHorizontal: 10 },
  googleButtonCompact: { minHeight: 46, borderRadius: 10, gap: 8 },
  googleTextCompact: { fontSize: 13.5 },
  registerRowCompact: { marginTop: 14, gap: 4 },
  registerTextCompact: { fontSize: 12.5 },
});
