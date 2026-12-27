import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  NavigationContainer,
  getFocusedRouteNameFromRoute,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import BienvenueScreen from '../features/auth/screens/BienvenueScreen';
import ConnexionScreen from '../features/auth/screens/ConnexionScreen';
import InscriptionScreen from '../features/auth/screens/InscriptionScreen';
import GroupeScreen from '../features/group/screens/GroupeScreen';
import DepensesScreen from '../features/expenses/screens/DepensesScreen';
import AjouterDepenseScreen from '../features/expenses/screens/AjouterDepenseScreen';
import AccueilScreen from '../features/home/screens/AccueilScreen';
import MenageScreen from '../features/home/screens/MenageScreen';
import CoursesScreen from '../features/home/screens/CoursesScreen';
import { deconnecter } from '../features/auth/authSlice';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { shadows } from '../theme/shadows';

const Tab = createBottomTabNavigator();
const AuthStack = createNativeStackNavigator();
const ExpensesStack = createNativeStackNavigator();

// Associe chaque nom d'onglet à son icône Ionicons (active / inactive)
const ICONES_ONGLETS = {
  Accueil: { active: 'home', inactive: 'home-outline' },
  Dépenses: { active: 'wallet', inactive: 'wallet-outline' },
  Ménage: { active: 'sparkles', inactive: 'sparkles-outline' },
  Courses: { active: 'cart', inactive: 'cart-outline' },
  Groupe: { active: 'people', inactive: 'people-outline' },
};

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen
        name="Bienvenue"
        component={BienvenueScreen}
        options={{ title: 'Bienvenue' }}
      />
      <AuthStack.Screen
        name="Connexion"
        component={ConnexionScreen}
        options={{ title: 'Connexion' }}
      />
      <AuthStack.Screen
        name="Inscription"
        component={InscriptionScreen}
        options={{ title: 'Inscription' }}
      />
    </AuthStack.Navigator>
  );
}

function ExpensesNavigator() {
  return (
    <ExpensesStack.Navigator screenOptions={{ headerShown: false }}>
      <ExpensesStack.Screen name="ListeDepenses" component={DepensesScreen} />
      <ExpensesStack.Screen
        name="AjouterDepense"
        component={AjouterDepenseScreen}
      />
    </ExpensesStack.Navigator>
  );
}

// Navigation latérale affichée sur les écrans larges (web / tablette).
function SidebarNavigation({ state, navigation }) {
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const compact = width < spacing.desktopBreakpoint;

  return (
    <View style={[styles.sidebar, compact && styles.sidebarCompact]}>
      <View pointerEvents="none" style={[styles.sidebarBlob, compact && styles.sidebarBlobCompact]} />

      <View style={[styles.sidebarBrand, compact && styles.sidebarBrandCompact]}>
        <View style={[styles.brandMark, compact && styles.brandMarkCompact]}>
          <Ionicons name="home" size={compact ? 22 : 30} color={colors.white} />
        </View>
        <View style={[styles.brandCopy, compact && styles.brandCopyCompact]}>
          <Text style={[styles.brandName, compact && styles.brandNameCompact]}>Dar</Text>
          <Text style={[styles.brandTag, compact && styles.brandTagCompact]}>
            La colocation, en mieux
          </Text>
        </View>
      </View>

      <View style={styles.navList}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const icone = ICONES_ONGLETS[route.name];
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityLabel={route.name}
              accessibilityState={{ selected: focused }}
              style={[
                styles.navItem,
                compact && styles.navItemCompact,
                focused && styles.navItemActive,
              ]}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
            >
              <Ionicons
                name={focused ? icone.active : icone.inactive}
                size={compact ? 19 : 22}
                color={focused ? colors.primary : '#475569'}
              />
              <Text
                style={[
                  styles.navLabel,
                  compact && styles.navLabelCompact,
                  focused && styles.navLabelActive,
                ]}
              >
                {route.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.sidebarFooter}>
        <View style={[styles.promoCard, compact && styles.promoCardCompact]}>
          <Image
            source={require('../../assets/illustration-maison.png')}
            style={[styles.promoImage, compact && styles.promoImageCompact]}
            resizeMode="contain"
          />
          <Text style={[styles.promoText, compact && styles.promoTextCompact]}>
            Une colocation{'\n'}plus organisée !
          </Text>
          <Ionicons name="heart-outline" size={compact ? 18 : 22} color={colors.primary} />
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Se déconnecter"
          style={[styles.sidebarLogout, compact && styles.sidebarLogoutCompact]}
          onPress={() => dispatch(deconnecter())}
        >
          <Ionicons
            name="log-out-outline"
            size={compact ? 16 : 17}
            color={colors.textMuted}
          />
          <Text style={[styles.sidebarLogoutText, compact && styles.sidebarLogoutTextCompact]}>
            Se déconnecter
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Barre d'onglets : un dock blanc posé en bas de l'écran.
function DockNavigation({ state, navigation }) {
  const { width } = useWindowDimensions();
  const avecSidebar = width >= spacing.sidebarBreakpoint;
  const compact = avecSidebar && width < spacing.desktopBreakpoint;

  return (
    <View
      style={[
        styles.dock,
        avecSidebar && styles.dockAvecSidebar,
        compact && styles.dockCompact,
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const icone = ICONES_ONGLETS[route.name];
        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityLabel={route.name}
            accessibilityState={{ selected: focused }}
            style={styles.dockItem}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
          >
            <View
              style={[
                styles.dockIcon,
                compact && styles.dockIconCompact,
                focused && styles.dockIconActive,
              ]}
            >
              <Ionicons
                name={focused ? icone.active : icone.inactive}
                size={22}
                color={focused ? colors.primary : '#64748B'}
              />
            </View>
            <Text
              style={[
                styles.dockLabel,
                compact && styles.dockLabelCompact,
                focused && styles.dockLabelActive,
              ]}
            >
              {route.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function MainTabsNavigator() {
  const { width } = useWindowDimensions();
  const avecSidebar = width >= spacing.sidebarBreakpoint;
  const largeurSidebar =
    width >= spacing.desktopBreakpoint ? spacing.sidebarWidth : spacing.sidebarWidthCompact;
  const sceneStyle = avecSidebar
    ? { marginLeft: largeurSidebar, paddingBottom: spacing.tabBarSpace }
    : undefined;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        sceneStyle,
      }}
      tabBar={({ state, navigation }) => {
        const routeActive = state.routes[state.index];
        const sousEcran = getFocusedRouteNameFromRoute(routeActive);
        const masquerDock =
          routeActive.name === 'Dépenses' && sousEcran === 'AjouterDepense';
        if (avecSidebar) {
          return (
            <>
              <SidebarNavigation state={state} navigation={navigation} />
              {masquerDock ? null : <DockNavigation state={state} navigation={navigation} />}
            </>
          );
        }
        if (masquerDock) {
          return null;
        }
        return <DockNavigation state={state} navigation={navigation} />;
      }}
    >
      <Tab.Screen name="Accueil" component={AccueilScreen} />
      <Tab.Screen
        name="Dépenses"
        component={ExpensesNavigator}
        options={({ route }) => ({
          sceneStyle: avecSidebar
            ? [
                sceneStyle,
                getFocusedRouteNameFromRoute(route) === 'AjouterDepense' && {
                  paddingBottom: 0,
                },
              ]
            : undefined,
        })}
      />
      <Tab.Screen name="Ménage" component={MenageScreen} />
      <Tab.Screen name="Courses" component={CoursesScreen} />
      <Tab.Screen name="Groupe" component={GroupeScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const utilisateur = useSelector((state) => state.auth.utilisateur);

  return (
    <NavigationContainer>
      {utilisateur ? <MainTabsNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: spacing.sidebarWidth,
    zIndex: 20,
    backgroundColor: '#F8FAFF',
    borderRightWidth: 1,
    borderRightColor: '#E8EEFA',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 14,
    overflow: 'hidden',
  },
  sidebarCompact: {
    width: spacing.sidebarWidthCompact,
    paddingHorizontal: 12,
    paddingTop: 18,
  },
  sidebarBlob: {
    position: 'absolute',
    bottom: -96,
    left: -96,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#DCE8FE',
  },
  sidebarBlobCompact: {
    bottom: -74,
    left: -74,
    width: 190,
    height: 190,
    borderRadius: 95,
  },
  sidebarBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginBottom: 32,
  },
  sidebarBrandCompact: { marginBottom: 22 },
  brandMark: {
    width: 62,
    height: 62,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    ...shadows.hero,
  },
  brandMarkCompact: { width: 44, height: 44, borderRadius: 12 },
  brandCopy: { marginLeft: 14, flexShrink: 1 },
  brandCopyCompact: { marginLeft: 10 },
  brandName: {
    color: colors.text,
    fontSize: 29,
    lineHeight: 33,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  brandNameCompact: { fontSize: 22, lineHeight: 26, letterSpacing: -0.5 },
  brandTag: { color: '#475569', fontSize: 12, fontWeight: '500', marginTop: 1 },
  brandTagCompact: { fontSize: 10, marginTop: 0 },
  navList: { paddingHorizontal: 2 },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 6,
  },
  navItemCompact: {
    height: 46,
    paddingHorizontal: 12,
    borderRadius: 14,
    marginBottom: 4,
  },
  navItemActive: {
    backgroundColor: '#E3EDFF',
  },
  navLabel: {
    marginLeft: 14,
    color: '#334155',
    fontSize: 16.5,
    fontWeight: '600',
  },
  navLabelCompact: { marginLeft: 11, fontSize: 14.5 },
  navLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  sidebarFooter: {
    marginTop: 'auto',
    alignItems: 'center',
  },
  promoCard: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: '#E3EDFF',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 14,
    marginBottom: 8,
  },
  promoCardCompact: {
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 10,
    marginBottom: 6,
  },
  promoImage: { width: 112, height: 80 },
  promoImageCompact: { width: 84, height: 62 },
  promoText: {
    color: colors.text,
    fontSize: 15.5,
    lineHeight: 21,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
  promoTextCompact: {
    fontSize: 13,
    lineHeight: 17,
    marginTop: 2,
    marginBottom: 8,
  },
  sidebarLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  sidebarLogoutCompact: { height: 32, paddingHorizontal: 8 },
  sidebarLogoutText: {
    marginLeft: 8,
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  sidebarLogoutTextCompact: { marginLeft: 6, fontSize: 12 },
  dock: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    height: 70,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#EDF1FA',
    borderRadius: 24,
    paddingHorizontal: 8,
    ...shadows.floating,
  },
  dockAvecSidebar: {
    left: spacing.sidebarWidth + 20,
    right: 20,
    bottom: 14,
    height: 74,
    borderRadius: 26,
    paddingHorizontal: 18,
  },
  dockCompact: {
    left: spacing.sidebarWidthCompact + 12,
    right: 12,
    bottom: 12,
    height: 68,
    borderRadius: 22,
    paddingHorizontal: 8,
  },
  dockItem: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  dockIcon: {
    width: 50,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  dockIconCompact: {
    width: 44,
    height: 28,
    borderRadius: 11,
  },
  dockIconActive: {
    backgroundColor: '#E3EDFF',
  },
  dockLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 3,
  },
  dockLabelCompact: { fontSize: 11.5 },
  dockLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
});
