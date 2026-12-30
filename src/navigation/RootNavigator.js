import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import AccueilScreen from '../features/announcements/screens/AccueilScreen';
import AjouterAnnonceScreen from '../features/announcements/screens/AjouterAnnonceScreen';
import ConnexionScreen from '../features/auth/screens/ConnexionScreen';
import InscriptionScreen from '../features/auth/screens/InscriptionScreen';
import GroupeScreen from '../features/group/screens/GroupeScreen';
import MenageScreen from '../features/chores/screens/MenageScreen';
import CoursesScreen from '../features/shopping/screens/CoursesScreen';
import FrigoScreen from '../features/shopping/screens/FrigoScreen';
import DepensesScreen from '../features/expenses/screens/DepensesScreen';
import AjouterDepenseScreen from '../features/expenses/screens/AjouterDepenseScreen';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

const Tab = createBottomTabNavigator();
const AuthStack = createNativeStackNavigator();
const AccueilStack = createNativeStackNavigator();
const CoursesStack = createNativeStackNavigator();
const ExpensesStack = createNativeStackNavigator();

// Écran temporaire réutilisable en attendant que chaque membre code son module
function EcranEnAttente({ route }) {
  return (
    <View style={styles.container}>
      <Text style={styles.titre}>{route.name}</Text>
      <Text style={styles.sousTitre}>
        Module prêt à être développé dans src/features/
      </Text>
    </View>
  );
}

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
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.surface,
        headerTitleStyle: { fontSize: 16, fontWeight: '700' },
        headerShadowVisible: false,
      }}
    >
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

function AccueilNavigator() {
  return (
    <AccueilStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.surface,
        headerTitleStyle: { fontSize: 16, fontWeight: '700' },
        headerShadowVisible: false,
      }}
    >
      <AccueilStack.Screen
        name="TableauDeBord"
        component={AccueilScreen}
        options={{ title: 'Accueil' }}
      />
      <AccueilStack.Screen
        name="AjouterAnnonce"
        component={AjouterAnnonceScreen}
        options={{ title: 'Nouvelle annonce' }}
      />
    </AccueilStack.Navigator>
  );
}

function CoursesNavigator() {
  return (
    <CoursesStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.surface,
        headerTitleStyle: { fontSize: 16, fontWeight: '700' },
        headerShadowVisible: false,
      }}
    >
      <CoursesStack.Screen
        name="ListeCourses"
        component={CoursesScreen}
        options={{ title: 'Courses' }}
      />
      <CoursesStack.Screen
        name="Frigo"
        component={FrigoScreen}
        options={{ title: 'Frigo' }}
      />
    </CoursesStack.Navigator>
  );
}

function ExpensesNavigator() {
  return (
    <ExpensesStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.surface,
        headerTitleStyle: { fontSize: 16, fontWeight: '700' },
        headerShadowVisible: false,
      }}
    >
      <ExpensesStack.Screen
        name="ListeDepenses"
        component={DepensesScreen}
        options={{ title: 'Dépenses' }}
      />
      <ExpensesStack.Screen
        name="AjouterDepense"
        component={AjouterDepenseScreen}
        options={{ title: 'Nouvelle dépense' }}
      />
    </ExpensesStack.Navigator>
  );
}

function MainTabsNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.surface,
        headerTitleStyle: { fontSize: 16, fontWeight: '700' },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingTop: spacing.xs,
          paddingBottom: spacing.sm,
          elevation: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarItemStyle: { paddingVertical: spacing.xs },
        tabBarIcon: ({ focused, color, size }) => {
          const icone = ICONES_ONGLETS[route.name];
          const nomIcone = focused ? icone.active : icone.inactive;
          return <Ionicons name={nomIcone} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Accueil"
        component={AccueilNavigator}
        options={{ headerShown: false }}
      />
      <Tab.Screen
        name="Dépenses"
        component={ExpensesNavigator}
        options={{ headerShown: false }}
      />
      <Tab.Screen name="Ménage" component={MenageScreen} />
      <Tab.Screen
        name="Courses"
        component={CoursesNavigator}
        options={{ headerShown: false }}
      />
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
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  titre: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  sousTitre: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
