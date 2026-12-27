import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';

const ATOUTS = [
  { icone: 'shield-checkmark', label: 'Sécurisé' },
  { icone: 'people', label: 'Communauté' },
  { icone: 'flash', label: 'Simple' },
];

export default function AuthBrandPanel({ style, mobile = false, compact = false }) {
  return (
    <View style={[styles.panel, mobile && styles.panelMobile, style]}>
      <View
        pointerEvents="none"
        style={[styles.halo, compact && styles.haloCompact]}
      />
      <View
        pointerEvents="none"
        style={[styles.haloBas, compact && styles.haloBasCompact]}
      />

      <View
        style={[
          styles.content,
          mobile && styles.contentMobile,
          compact && styles.contentCompact,
        ]}
      >
        <View style={styles.brand}>
          <View style={[styles.brandMark, mobile && styles.brandMarkMobile, compact && styles.brandMarkCompact]}>
            <Ionicons name="home" size={mobile ? 32 : compact ? 20 : 40} color={colors.white} />
          </View>
          <View style={[styles.brandCopy, compact && styles.brandCopyCompact]}>
            <Text style={[styles.brandName, mobile && styles.brandNameMobile, compact && styles.brandNameCompact]}>
              Dar
            </Text>
            <Text style={[styles.brandTag, mobile && styles.brandTagMobile, compact && styles.brandTagCompact]}>
              La colocation, en mieux
            </Text>
          </View>
        </View>

        <Text style={[styles.title, mobile && styles.titleMobile, compact && styles.titleCompact]}>
          Trouvez votre{'\n'}colocation idéale
        </Text>
        <Text style={[styles.lead, mobile && styles.leadMobile, compact && styles.leadCompact]}>
          Partagez un logement,{'\n'}créez de nouvelles amitiés.
        </Text>
      </View>

      <View style={[styles.scene, mobile && styles.sceneMobile, compact && styles.sceneCompact]}>
        <Image
          source={require('../../../../assets/illustration-salon.png')}
          style={styles.sceneImage}
          resizeMode="cover"
          accessibilityLabel="Salon de colocation : canapé, plantes et table basse"
        />
      </View>

      <View style={[styles.footer, mobile && styles.footerMobile, compact && styles.footerCompact]}>
        <View
          pointerEvents="none"
          style={[styles.waveBase, mobile && styles.waveBaseMobile, compact && styles.waveBaseCompact]}
        />
        <View
          pointerEvents="none"
          style={[styles.waveCrest, compact && styles.waveCrestCompact]}
        />
        <View style={styles.badges}>
          {ATOUTS.map((atout) => (
            <View key={atout.label} style={styles.badge}>
              <View style={[styles.badgeIcon, compact && styles.badgeIconCompact]}>
                <Ionicons name={atout.icone} size={compact ? 14 : 21} color={colors.white} />
              </View>
              <Text style={[styles.badgeLabel, compact && styles.badgeLabelCompact]}>{atout.label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: '#CBDCFB',
    overflow: 'hidden',
    flexDirection: 'column',
  },
  panelMobile: {
    width: '100%',
  },
  halo: {
    position: 'absolute',
    top: -150,
    right: -120,
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: '#DDEAFF',
    opacity: 0.6,
  },
  haloCompact: {
    top: -90,
    right: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  haloBas: {
    position: 'absolute',
    top: 190,
    left: -100,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: '#E4EEFF',
    opacity: 0.45,
  },
  haloBasCompact: {
    top: 130,
    left: -70,
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  content: { paddingHorizontal: 36, paddingTop: 36 },
  contentMobile: { paddingHorizontal: 24, paddingTop: 40 },
  contentCompact: { paddingHorizontal: 16, paddingTop: 20 },
  brand: { flexDirection: 'row', alignItems: 'center' },
  brandMark: {
    width: 80,
    height: 80,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  brandMarkMobile: { width: 64, height: 64, borderRadius: 18 },
  brandMarkCompact: { width: 40, height: 40, borderRadius: 11 },
  brandCopy: { marginLeft: 16 },
  brandCopyCompact: { marginLeft: 10 },
  brandName: {
    color: colors.text,
    fontSize: 38,
    lineHeight: 42,
    fontWeight: '800',
    letterSpacing: -0.9,
  },
  brandNameMobile: { fontSize: 30, lineHeight: 34 },
  brandNameCompact: { fontSize: 22, lineHeight: 26, letterSpacing: -0.5 },
  brandTag: { color: '#33415C', fontSize: 14, fontWeight: '500', marginTop: 2 },
  brandTagMobile: { fontSize: 12.5 },
  brandTagCompact: { fontSize: 9.5, marginTop: 1 },
  title: {
    color: colors.text,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 28,
  },
  titleMobile: { fontSize: 27, lineHeight: 34, marginTop: 24 },
  titleCompact: { fontSize: 18, lineHeight: 24, letterSpacing: -0.4, marginTop: 18 },
  lead: {
    color: '#33415C',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 12,
  },
  leadMobile: { fontSize: 15, lineHeight: 22, marginTop: 10 },
  leadCompact: { fontSize: 11, lineHeight: 16, marginTop: 8 },
  scene: { flex: 1, minHeight: 150, marginBottom: -160 },
  sceneMobile: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    height: 310,
    minHeight: 0,
    marginBottom: -180,
  },
  sceneCompact: { minHeight: 60, marginBottom: -110 },
  sceneImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  footer: {
    height: 160,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  footerMobile: { height: 180, paddingBottom: 30 },
  footerCompact: { height: 110, paddingHorizontal: 10, paddingBottom: 10 },
  waveBase: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 96,
    backgroundColor: colors.primary,
  },
  waveBaseMobile: { height: 110 },
  waveBaseCompact: { height: 66 },
  waveCrest: {
    position: 'absolute',
    top: 18,
    right: -110,
    width: 560,
    height: 560,
    borderRadius: 280,
    backgroundColor: colors.primary,
  },
  waveCrestCompact: {
    top: 16,
    right: -70,
    width: 380,
    height: 380,
    borderRadius: 190,
  },
  badges: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
  },
  badge: { alignItems: 'center', flex: 1 },
  badgeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  badgeIconCompact: { width: 30, height: 30, borderRadius: 15 },
  badgeLabel: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
  },
  badgeLabelCompact: { fontSize: 9.5, marginTop: 5 },
});
