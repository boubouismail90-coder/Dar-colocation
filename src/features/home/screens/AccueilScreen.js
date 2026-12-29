import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { deconnecter } from '../../auth/authSlice';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { shadows } from '../../../theme/shadows';

const formatMontant = (montant) =>
  `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(montant)} MAD`;

export default function AccueilScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const estDesktop = width >= spacing.desktopBreakpoint;
  const avecSidebar = width >= spacing.sidebarBreakpoint;
  const dispatch = useDispatch();
  const utilisateur = useSelector((state) => state.auth.utilisateur);
  const groupe = useSelector((state) => state.group.groupe);
  const depenses = useSelector((state) => state.expenses?.depenses ?? []);
  const [menuOuvert, setMenuOuvert] = useState(false);

  const total = depenses.reduce((somme, item) => somme + (Number(item.montantMAD) || 0), 0);
  const prenom = utilisateur?.nom?.trim().split(/\s+/)[0] || 'colocataire';
  const nomComplet = utilisateur?.nom?.trim() || 'Colocataire';
  const initiale = prenom.charAt(0).toUpperCase();
  const membres = groupe?.membres ?? [];
  const nombreDepenses = depenses.length;
  const nombreMembres = membres.length;

  const avatarMenu = (
    <View style={styles.profileWrap}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Mon compte"
        style={styles.profileChip}
        onPress={() => setMenuOuvert((ouvert) => !ouvert)}
        activeOpacity={0.85}
      >
        <View style={[styles.avatar, !avecSidebar && styles.avatarMobile]}>
          <Text style={[styles.avatarText, !avecSidebar && styles.avatarTextMobile]}>{initiale}</Text>
        </View>
        <Ionicons
          name={menuOuvert ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textMuted}
        />
      </TouchableOpacity>

      {menuOuvert ? (
        <View style={styles.menu}>
          <View style={styles.menuHeader}>
            <Text style={styles.menuName} numberOfLines={1}>
              {nomComplet}
            </Text>
            <Text style={styles.menuStatus}>Connecté</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Se déconnecter"
            style={styles.menuLogout}
            onPress={() => {
              setMenuOuvert(false);
              dispatch(deconnecter());
            }}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            <Text style={styles.menuLogoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        estDesktop ? styles.contentDesktop : styles.contentMobile,
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.page}>
        {estDesktop ? (
          <>
            <View pointerEvents="none" style={styles.headerBlob} />
            <View pointerEvents="none" style={styles.headerBlobSmall} />
            <Image
              source={require('../../../../assets/illustration-maison.png')}
              style={styles.headerHouse}
              resizeMode="contain"
              pointerEvents="none"
              accessibilityLabel="Maison de colocation entourée d'arbres"
            />
          </>
        ) : (
          <>
            <View pointerEvents="none" style={styles.headerBlobMobile} />
            <Image
              source={require('../../../../assets/illustration-maison.png')}
              style={styles.headerHouseMobile}
              resizeMode="contain"
              pointerEvents="none"
              accessibilityLabel="Maison de colocation entourée d'arbres"
            />
          </>
        )}

        {!avecSidebar ? (
          <View style={styles.topbar}>
            <View style={styles.brandMark}>
              <Ionicons name="home" size={18} color={colors.white} />
            </View>
            <Text style={styles.brand}>Dar</Text>
            {avatarMenu}
          </View>
        ) : (
          <View style={styles.topActions}>{avatarMenu}</View>
        )}

        <View style={[styles.header, estDesktop && styles.headerDesktop]}>
          <View style={[styles.greetingWrap, !estDesktop && styles.greetingWrapMobile]}>
            <Text style={[styles.greeting, estDesktop && styles.greetingDesktop]}>
              <Text style={styles.wave}>👋 </Text>Bonjour, {prenom}
            </Text>
            <Text style={[styles.subtitle, estDesktop && styles.subtitleDesktop]}>
              Tout est plus simple ensemble.
            </Text>
          </View>
        </View>

        <View style={[styles.heroCard, estDesktop && styles.heroCardDesktop]}>
          <View pointerEvents="none" style={[styles.heroCircle, styles.heroCircleA]} />
          <View pointerEvents="none" style={[styles.heroCircle, styles.heroCircleB]} />
          <View pointerEvents="none" style={[styles.heroCircle, styles.heroCircleC]} />

          <Image
            source={require('../../../../assets/illustration-depenses.png')}
            style={[styles.heroArt, estDesktop && styles.heroArtDesktop]}
            resizeMode="contain"
            pointerEvents="none"
            accessibilityLabel="Reçu et pièces d'or"
          />

          <View style={styles.heroContent}>
            <View style={styles.heroTop}>
              <View style={styles.heroIcon}>
                <Ionicons name="wallet-outline" size={24} color={colors.white} />
              </View>
              <Text style={[styles.heroTitle, estDesktop && styles.heroTitleDesktop]}>
                Dépenses partagées
              </Text>
            </View>

            <Text style={[styles.heroValue, estDesktop && styles.heroValueDesktop]}>
              {formatMontant(total)}
            </Text>
            <Text style={[styles.heroHint, estDesktop && styles.heroHintDesktop]}>
              {nombreDepenses
                ? `${nombreDepenses} dépense${nombreDepenses > 1 ? 's' : ''} enregistrée${nombreDepenses > 1 ? 's' : ''}`
                : 'Commencez à suivre les dépenses du groupe'}
            </Text>

            <View style={styles.heroActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Ajouter une dépense"
                style={styles.heroButton}
                onPress={() => navigation.navigate('Dépenses', { screen: 'AjouterDepense' })}
                activeOpacity={0.86}
              >
                <Ionicons name="add" size={18} color={colors.primary} />
                <Text style={styles.heroButtonText}>Ajouter une dépense</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.heroButton}
                onPress={() => navigation.navigate('Dépenses')}
                activeOpacity={0.86}
              >
                <Text style={styles.heroButtonText}>Voir les dépenses</Text>
                <Ionicons name="arrow-forward" size={17} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={[styles.cardsRow, estDesktop ? styles.cardsRowDesktop : styles.cardsColumn]}>
          <View style={styles.card}>
            <View pointerEvents="none" style={styles.cardWave} />
            <View pointerEvents="none" style={styles.cardWave2} />
            <View style={styles.cardContent}>
              <View style={styles.cardHeader}>
                <View style={[styles.cardIcon, styles.cardIconBlue]}>
                  <Ionicons name="receipt-outline" size={22} color={colors.primary} />
                </View>
                <Text style={styles.cardTitle}>Dépenses enregistrées</Text>
              </View>
              <Text style={styles.cardValue}>{nombreDepenses}</Text>
              <Text style={styles.cardHint}>
                {nombreDepenses
                  ? `${nombreDepenses} dépense${nombreDepenses > 1 ? 's' : ''} enregistrée${nombreDepenses > 1 ? 's' : ''}`
                  : 'Aucune dépense pour le moment'}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.cardButton}
                onPress={() => navigation.navigate('Dépenses')}
                activeOpacity={0.86}
              >
                <Text style={styles.cardButtonText}>Voir toutes</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.card}>
            <Ionicons
              name="people"
              size={108}
              color="#EEF3FC"
              style={styles.cardPeople}
              pointerEvents="none"
            />
            <View style={styles.cardContent}>
              <View style={styles.cardHeader}>
                <View style={[styles.cardIcon, styles.cardIconGreen]}>
                  <Ionicons name="people-outline" size={22} color="#16A34A" />
                </View>
                <Text style={styles.cardTitle}>Colocataires</Text>
              </View>
              <Text style={styles.cardValue}>{nombreMembres}</Text>
              <Text style={styles.cardHint}>
                {nombreMembres
                  ? `${nombreMembres} colocataire${nombreMembres > 1 ? 's' : ''}`
                  : 'Aucun colocataire pour le moment'}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.cardButton}
                onPress={() => navigation.navigate('Groupe')}
                activeOpacity={0.86}
              >
                <Text style={styles.cardButtonText}>Gérer le groupe</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F3F6FC' },
  content: { width: '100%', maxWidth: spacing.screenMax, alignSelf: 'center' },
  contentMobile: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: spacing.tabBarSpace },
  contentDesktop: { paddingHorizontal: 28, paddingTop: 20, paddingBottom: 24 },
  page: { position: 'relative', width: '100%' },

  headerBlob: {
    position: 'absolute',
    right: -26,
    top: -30,
    width: 340,
    height: 240,
    borderRadius: 130,
    backgroundColor: '#DCE8FE',
  },
  headerBlobSmall: {
    position: 'absolute',
    right: 270,
    top: -34,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#E4EEFF',
  },
  headerHouse: { position: 'absolute', right: 22, top: 44, width: 300, height: 222 },
  headerBlobMobile: {
    position: 'absolute',
    right: -56,
    top: -26,
    width: 190,
    height: 140,
    borderRadius: 80,
    backgroundColor: '#DCE8FE',
  },
  headerHouseMobile: { position: 'absolute', right: -2, top: 0, width: 112, height: 84 },

  topbar: { height: 58, flexDirection: 'row', alignItems: 'center', zIndex: 30 },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    ...shadows.hero,
  },
  brand: {
    marginLeft: 9,
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  topActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    zIndex: 30,
  },

  profileWrap: { position: 'relative', zIndex: 30, marginLeft: 'auto' },
  profileChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#EDF1FA',
    ...shadows.card,
  },
  avatarMobile: { width: 42, height: 42, borderRadius: 21 },
  avatarText: { color: colors.primary, fontSize: 21, fontWeight: '800' },
  avatarTextMobile: { fontSize: 17 },
  menu: {
    position: 'absolute',
    top: 56,
    right: 0,
    width: 222,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDF1FA',
    padding: 8,
    ...shadows.floating,
  },
  menuHeader: {
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2FA',
    marginBottom: 6,
  },
  menuName: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
  menuStatus: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  menuLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
  },
  menuLogoutText: { color: colors.danger, fontSize: 14, fontWeight: '700' },

  header: { position: 'relative', minHeight: 88, justifyContent: 'center' },
  headerDesktop: { minHeight: 104, justifyContent: 'flex-start', paddingTop: 4 },
  greetingWrap: { flexShrink: 1 },
  greetingWrapMobile: { paddingRight: 106 },
  greeting: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  greetingDesktop: { fontSize: 40, lineHeight: 48, letterSpacing: -1 },
  wave: { fontSize: 26 },
  subtitle: { color: colors.textMuted, fontSize: 14.5, lineHeight: 20, marginTop: 4 },
  subtitleDesktop: { fontSize: 17, lineHeight: 24, marginTop: 6 },

  heroCard: {
    position: 'relative',
    zIndex: 2,
    backgroundColor: colors.primary,
    borderRadius: 22,
    padding: 20,
    marginTop: 16,
    overflow: 'hidden',
    ...shadows.hero,
  },
  heroCardDesktop: {
    padding: 28,
    paddingRight: 290,
    minHeight: 212,
    marginTop: 20,
  },
  heroCircle: { position: 'absolute', zIndex: 0 },
  heroCircleA: {
    right: -70,
    top: -90,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: '#4C86F5',
    opacity: 0.55,
  },
  heroCircleB: {
    right: 110,
    bottom: -120,
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: '#1D4ED8',
    opacity: 0.5,
  },
  heroCircleC: {
    left: -70,
    bottom: -100,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: '#4C86F5',
    opacity: 0.35,
  },
  heroArt: {
    position: 'absolute',
    right: 6,
    bottom: 8,
    width: 98,
    height: 98,
    zIndex: 1,
  },
  heroArtDesktop: { right: 22, bottom: -2, width: 216, height: 216 },
  heroContent: { position: 'relative', zIndex: 1 },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginRight: 12,
  },
  heroTitle: { color: colors.white, fontSize: 17, fontWeight: '700', flexShrink: 1 },
  heroTitleDesktop: { fontSize: 19 },
  heroValue: {
    color: colors.white,
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '800',
    letterSpacing: -1,
    marginTop: 14,
  },
  heroValueDesktop: { fontSize: 54, lineHeight: 60, marginTop: 16 },
  heroHint: {
    color: '#DBEAFE',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
    maxWidth: '66%',
  },
  heroHintDesktop: { fontSize: 16, lineHeight: 22, maxWidth: '100%' },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  heroButtonText: { color: colors.primary, fontSize: 15, fontWeight: '700' },

  cardsRow: { position: 'relative', zIndex: 2 },
  cardsRowDesktop: { flexDirection: 'row', gap: 18, marginTop: 18 },
  cardsColumn: { gap: 14, marginTop: 16 },
  card: {
    flex: 1,
    position: 'relative',
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: '#EEF2FA',
    overflow: 'hidden',
    ...shadows.card,
  },
  cardContent: { position: 'relative', zIndex: 1 },
  cardWave: {
    position: 'absolute',
    right: -50,
    bottom: -84,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: '#F4F8FF',
    zIndex: 0,
  },
  cardWave2: {
    position: 'absolute',
    right: 96,
    bottom: -120,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#EDF4FF',
    zIndex: 0,
  },
  cardPeople: { position: 'absolute', right: 14, top: 62, zIndex: 0 },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  cardIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardIconBlue: { backgroundColor: '#E4EEFF' },
  cardIconGreen: { backgroundColor: '#DCF7E7' },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '700', flexShrink: 1 },
  cardValue: {
    color: colors.text,
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '800',
    letterSpacing: -1,
    marginTop: 14,
  },
  cardHint: { color: colors.textMuted, fontSize: 14.5, lineHeight: 20, marginTop: 4 },
  cardButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    backgroundColor: '#E4EEFF',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 16,
    marginTop: 18,
  },
  cardButtonText: { color: colors.primary, fontSize: 14.5, fontWeight: '700' },
});
