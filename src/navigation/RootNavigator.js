import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { StatusBar } from 'expo-status-bar';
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
import { shadows } from '../theme/spacing';

const Tab = createBottomTabNavigator();
const AuthStack = createNativeStackNavigator();
const AccueilStack = createNativeStackNavigator();
const CoursesStack = createNativeStackNavigator();
const ExpensesStack = createNativeStackNavigator();

// Associe chaque nom d'onglet à son icône Ionicons (active / inactive)
const ICONES_ONGLETS = {
  Accueil: { active: 'home', inactive: 'home-outline' },
  Dépenses: { active: 'wallet', inactive: 'wallet-outline' },
  Ménage: { active: 'sparkles', inactive: 'sparkles-outline' },
  Courses: { active: 'cart', inactive: 'cart-outline' },
  Groupe: { active: 'people', inactive: 'people-outline' },
};

// En-tête clair et discret : le grand titre est affiché dans l'écran
const STYLE_ENTETE = {
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.primary,
  headerTitleStyle: { fontSize: 15, fontWeight: '700', color: colors.textMuted },
  headerTitleAlign: 'center',
  headerShadowVisible: false,
};

function AuthNavigator() {
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
        ...STYLE_ENTETE,
        contentStyle: { backgroundColor: colors.background },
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
        ...STYLE_ENTETE,
        contentStyle: { backgroundColor: colors.background },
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
        ...STYLE_ENTETE,
        contentStyle: { backgroundColor: colors.background },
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
        ...STYLE_ENTETE,
        contentStyle: { backgroundColor: colors.background },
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
        ...STYLE_ENTETE,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          ...shadows.card,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarIconStyle: { height: 23 },
        tabBarIcon: ({ focused, color }) => {
          const icone = ICONES_ONGLETS[route.name];
          const nomIcone = focused ? icone.active : icone.inactive;
          return <Ionicons name={nomIcone} size={22} color={color} />;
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
      <StatusBar style={utilisateur ? 'dark' : 'light'} />
      {utilisateur ? <MainTabsNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
