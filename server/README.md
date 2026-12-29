# API Dar (SQLite)

L'API utilise SQLite dans `server/data/dar.sqlite` et ne demande ni SQL Server ni installation de dépendance Node supplémentaire. Node.js 22.5 ou plus récent est requis pour `node:sqlite`.

Depuis la racine du projet :

```bash
npm run api
```

L'API écoute sur le port 3000 et sur toutes les interfaces réseau. `GET /health` vérifie le service; `POST /auth/register` et `POST /auth/login` gèrent les comptes. Les mots de passe sont dérivés avec scrypt et ne sont pas stockés en clair.

L'application lit `EXPO_PUBLIC_API_URL` depuis le `.env` à la racine. Sur un téléphone, le téléphone et le PC doivent être sur le même Wi-Fi et l'adresse doit être l'IPv4 du PC. Après modification du `.env`, redémarrer Expo.

## Dépenses et notifications de groupe

Les membres qui doivent recevoir les notifications doivent d'abord créer un compte, puis être ajoutés au groupe avec l'adresse e-mail de ce compte. Le serveur envoie une notification lors de l'ajout ou de la modification d'une dépense et conserve l'échéance pour envoyer un rappel au groupe.

Chaque appareil doit autoriser les notifications et obtenir un token Expo. Configurez un projet EAS avec `npx eas-cli@latest init`, puis fournissez son identifiant dans `EXPO_PUBLIC_EAS_PROJECT_ID` à l'application. Les notifications push nécessitent un development build et un serveur API joignable par tous les appareils, qui reste en ligne pour envoyer les rappels d'échéance.
