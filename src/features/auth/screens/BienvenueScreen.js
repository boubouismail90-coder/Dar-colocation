import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';

const GRAND_ECRAN = 900;

export default function BienvenueScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const estGrand = width >= GRAND_ECRAN;
  const largeurColonne = Math.min(estGrand ? 520 : 440, width - 48);
  const largeurIllustration = estGrand ? Math.min(520, largeurColonne) : largeurColonne;

  return (
    <View style={styles.page}>
      <View pointerEvents="none" style={styles.circleTopLeftPale} />
      <View pointerEvents="none" style={styles.circleTopLeft} />
      <View pointerEvents="none" style={styles.circleRightPale} />
      <View pointerEvents="none" style={styles.circleBottomPale} />
      <View pointerEvents="none" style={styles.circleBottomRight} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, estGrand && styles.contentLarge]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.column, estGrand && styles.columnLarge]}>
          <View style={styles.brand}>
            <View style={[styles.brandMark, estGrand && styles.brandMarkLarge]}>
              <Ionicons name="home" size={estGrand ? 26 : 23} color={colors.white} />
            </View>
            <View style={styles.brandCopy}>
              <Text style={[styles.brandName, estGrand && styles.brandNameLarge]}>Dar</Text>
              <Text style={[styles.brandTag, estGrand && styles.brandTagLarge]}>
                La colocation, en mieux
              </Text>
            </View>
          </View>

          <Text style={[styles.title, estGrand && styles.titleLarge]}>
            <Text style={styles.titleDark}>La colocation,{'\n'}</Text>
            <Text style={styles.titleBlue}>en mieux.</Text>
          </Text>
          <View pointerEvents="none" style={styles.underline} />

          <Text style={[styles.subtitle, estGrand && styles.subtitleLarge]}>
            Gérez vos dépenses, vos tâches{'\n'}et votre vie en colocation facilement.
          </Text>

          <View
            style={[
              styles.scene,
              { width: largeurIllustration, height: Math.round(largeurIllustration / 1.5) },
              estGrand && styles.sceneLarge,
            ]}
          >
            <Image
              source={require('../../../../assets/illustration-colocation.png')}
              style={styles.sceneImage}
              resizeMode="contain"
              accessibilityLabel="Quatre colocataires discutent dans un salon avec un canapé bleu, une maison et une table basse"
            />
          </View>

          <View style={styles.dots}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>

          <View style={[styles.actions, estGrand && styles.actionsLarge]}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Commencer"
              style={styles.primaryButton}
              onPress={() => navigation?.navigate('Inscription')}
              activeOpacity={0.86}
            >
              <Text style={styles.primaryText}>Commencer</Text>
              <Ionicons name="arrow-forward" size={20} color={colors.white} />
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Se connecter"
              style={styles.secondaryButton}
              onPress={() => navigation?.navigate('Connexion')}
              activeOpacity={0.86}
            >
              <Text style={styles.secondaryText}>Se connecter</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              style={styles.linkButton}
              onPress={() => navigation?.navigate('Inscription')}
              hitSlop={8}
            >
              <Text style={styles.linkText}>Créer un compte</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#EAF1FE',
    overflow: 'hidden',
  },
  circleTopLeftPale: {
    position: 'absolute',
    top: -120,
    left: -170,
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: '#D7E5FD',
  },
  circleTopLeft: {
    position: 'absolute',
    top: -170,
    left: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#BBD3FB',
  },
  circleRightPale: {
    position: 'absolute',
    top: 300,
    right: -150,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: '#DBE8FD',
  },
  circleBottomPale: {
    position: 'absolute',
    bottom: -130,
    right: -70,
    width: 380,
    height: 380,
    borderRadius: 190,
    backgroundColor: '#D2E1FC',
  },
  circleBottomRight: {
    position: 'absolute',
    bottom: -180,
    right: -140,
    width: 330,
    height: 330,
    borderRadius: 165,
    backgroundColor: '#B2CEFB',
  },
  scroll: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 28,
  },
  contentLarge: { paddingVertical: 36 },
  column: { width: '100%', maxWidth: 440, alignItems: 'center' },
  columnLarge: { maxWidth: 560 },
  brand: { flexDirection: 'row', alignItems: 'center' },
  brandMark: {
    width: 48,
    height: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    ...shadows.hero,
  },
  brandMarkLarge: { width: 54, height: 54, borderRadius: 15 },
  brandCopy: { marginLeft: 12 },
  brandName: {
    color: colors.text,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  brandNameLarge: { fontSize: 34, lineHeight: 38 },
  brandTag: { color: '#33415C', fontSize: 11.5, fontWeight: '500', marginTop: 1 },
  brandTagLarge: { fontSize: 13 },
  title: {
    textAlign: 'center',
    fontSize: 30,
    lineHeight: 37,
    fontWeight: '800',
    letterSpacing: -0.9,
    marginTop: 24,
  },
  titleLarge: { fontSize: 40, lineHeight: 48, marginTop: 30 },
  titleDark: { color: colors.text },
  titleBlue: { color: colors.primary },
  underline: {
    width: 96,
    height: 9,
    borderBottomWidth: 3,
    borderColor: '#B4CDFB',
    borderBottomLeftRadius: 60,
    borderBottomRightRadius: 60,
    marginTop: 4,
    transform: [{ rotate: '-2deg' }],
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15.5,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 14,
  },
  subtitleLarge: { fontSize: 17, lineHeight: 25, marginTop: 16 },
  scene: { marginTop: 8, alignSelf: 'center' },
  sceneLarge: { marginTop: 12 },
  sceneImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  dots: { flexDirection: 'row', gap: 7, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#C3D5F7' },
  dotActive: { backgroundColor: colors.primary },
  actions: { width: '100%', maxWidth: 400, marginTop: 14 },
  actionsLarge: { maxWidth: 420, marginTop: 18 },
  primaryButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingHorizontal: 24,
    ...shadows.hero,
  },
  primaryText: { color: colors.white, fontSize: 17, fontWeight: '800' },
  secondaryButton: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 999,
    paddingHorizontal: 24,
    marginTop: 12,
  },
  secondaryText: { color: colors.text, fontSize: 16.5, fontWeight: '700' },
  linkButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 4,
  },
  linkText: { color: colors.primary, fontSize: 16, fontWeight: '700' },
});
