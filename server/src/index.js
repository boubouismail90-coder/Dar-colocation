const { createServer } = require('node:http');
const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.PORT || 3000);
const dataDirectory = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDirectory, { recursive: true });

const database = new DatabaseSync(path.join(dataDirectory, 'dar.sqlite'));
database.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS utilisateurs (
    id TEXT PRIMARY KEY NOT NULL,
    nom TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    mot_de_passe_hash TEXT NOT NULL,
    date_creation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY NOT NULL,
    utilisateur_id TEXT NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
    date_creation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS groupes (
    id TEXT PRIMARY KEY NOT NULL,
    nom TEXT NOT NULL,
    proprietaire_id TEXT NOT NULL REFERENCES utilisateurs(id),
    date_creation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS membres_groupe (
    groupe_id TEXT NOT NULL REFERENCES groupes(id) ON DELETE CASCADE,
    utilisateur_id TEXT NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
    date_ajout TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (groupe_id, utilisateur_id)
  );
  CREATE TABLE IF NOT EXISTS appareils_notifications (
    utilisateur_id TEXT NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
    push_token TEXT NOT NULL UNIQUE,
    date_maj TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS rappels_depenses (
    depense_id TEXT PRIMARY KEY NOT NULL,
    groupe_id TEXT NOT NULL REFERENCES groupes(id) ON DELETE CASCADE,
    titre TEXT NOT NULL,
    montant REAL NOT NULL,
    devise TEXT NOT NULL,
    date_echeance TEXT NOT NULL,
    envoye INTEGER NOT NULL DEFAULT 0
  );
`);

const utilisateurParEmail = database.prepare(
  'SELECT id, nom, email, mot_de_passe_hash FROM utilisateurs WHERE email = ?'
);
const creerUtilisateur = database.prepare(
  'INSERT INTO utilisateurs (id, nom, email, mot_de_passe_hash) VALUES (?, ?, ?, ?)'
);
const creerSession = database.prepare(
  'INSERT INTO sessions (token, utilisateur_id) VALUES (?, ?)'
);
const utilisateurParSession = database.prepare(
  'SELECT utilisateurs.id, utilisateurs.nom, utilisateurs.email FROM sessions JOIN utilisateurs ON utilisateurs.id = sessions.utilisateur_id WHERE sessions.token = ?'
);
const groupeParMembre = database.prepare(
  'SELECT groupes.id, groupes.nom, groupes.proprietaire_id FROM groupes JOIN membres_groupe ON membres_groupe.groupe_id = groupes.id WHERE membres_groupe.utilisateur_id = ? LIMIT 1'
);
const membresParGroupe = database.prepare(
  'SELECT utilisateurs.id, utilisateurs.nom, utilisateurs.email FROM membres_groupe JOIN utilisateurs ON utilisateurs.id = membres_groupe.utilisateur_id WHERE membres_groupe.groupe_id = ? ORDER BY membres_groupe.date_ajout'
);
const appareilsParGroupe = database.prepare(
  'SELECT appareils_notifications.push_token FROM membres_groupe JOIN appareils_notifications ON appareils_notifications.utilisateur_id = membres_groupe.utilisateur_id WHERE membres_groupe.groupe_id = ?'
);
const rappelEchu = database.prepare(
  'SELECT depense_id, groupe_id, titre, montant, devise FROM rappels_depenses WHERE envoye = 0 AND date_echeance <= ?'
);
const marquerRappelEnvoye = database.prepare(
  'UPDATE rappels_depenses SET envoye = 1 WHERE depense_id = ?'
);

function envoyer(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  response.end(JSON.stringify(body));
}

function utilisateurConnecte(request) {
  const autorisation = String(request.headers.authorization || '');
  const token = autorisation.startsWith('Bearer ') ? autorisation.slice(7) : '';
  return token ? utilisateurParSession.get(token) : null;
}

async function envoyerNotificationsGroupe(groupeId, titre, corps, donnees = {}) {
  const tokens = appareilsParGroupe.all(groupeId).map((ligne) => ligne.push_token);
  if (tokens.length === 0) return false;

  const messages = tokens.map((to) => ({
    to,
    title: titre,
    body: corps,
    sound: 'default',
    data: donnees,
    priority: 'high',
  }));
  for (let index = 0; index < messages.length; index += 100) {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(messages.slice(index, index + 100)),
    });
    if (!response.ok) throw new Error(`Expo Push API HTTP ${response.status}`);
  }
  return true;
}

async function envoyerRappelsEchus() {
  const rappels = rappelEchu.all(new Date().toISOString());
  for (const rappel of rappels) {
    try {
      const envoye = await envoyerNotificationsGroupe(
        rappel.groupe_id,
        'Échéance de dépense',
        `${rappel.titre} (${rappel.montant} ${rappel.devise}) arrive à échéance aujourd’hui.`,
        { type: 'expense-due', expenseId: rappel.depense_id }
      );
      if (envoye) marquerRappelEnvoye.run(rappel.depense_id);
    } catch (error) {
      console.error('Envoi du rappel impossible :', error.message);
    }
  }
}

function lireCorps(request) {
  return new Promise((resolve, reject) => {
    let contenu = '';
    request.setEncoding('utf8');
    request.on('data', (morceau) => {
      contenu += morceau;
      if (contenu.length > 16_384) reject(new Error('Corps de requête trop volumineux.'));
    });
    request.on('end', () => {
      try {
        resolve(contenu ? JSON.parse(contenu) : {});
      } catch {
        reject(new Error('Corps JSON invalide.'));
      }
    });
    request.on('error', reject);
  });
}

function hasherMotDePasse(motDePasse, sel = randomBytes(16).toString('hex')) {
  const derive = scryptSync(motDePasse, sel, 64).toString('hex');
  return `${sel}:${derive}`;
}

function verifierMotDePasse(motDePasse, empreinte) {
  const [sel, empreinteAttendue] = empreinte.split(':');
  const empreinteReelle = scryptSync(motDePasse, sel, 64);
  const attendue = Buffer.from(empreinteAttendue, 'hex');
  return attendue.length === empreinteReelle.length && timingSafeEqual(attendue, empreinteReelle);
}

async function traiter(request, response) {
  if (request.method === 'OPTIONS') return envoyer(response, 204, {});
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

  if (request.method === 'GET' && url.pathname === '/health') {
    return envoyer(response, 200, { ok: true, service: 'dar-api', database: 'sqlite' });
  }

  if (url.pathname === '/groups/current' && request.method === 'GET') {
    const utilisateur = utilisateurConnecte(request);
    if (!utilisateur) return envoyer(response, 401, { message: 'Connexion requise.' });
    const groupe = groupeParMembre.get(utilisateur.id);
    if (!groupe) return envoyer(response, 200, { groupe: null });
    return envoyer(response, 200, {
      groupe: {
        id: groupe.id,
        nom: groupe.nom,
        proprietaireId: groupe.proprietaire_id,
        membres: membresParGroupe.all(groupe.id),
      },
    });
  }

  if (request.method === 'POST' && [
    '/groups',
    '/groups/current/members',
    '/groups/current/expenses',
    '/notifications/device',
  ].includes(url.pathname)) {
    const utilisateur = utilisateurConnecte(request);
    if (!utilisateur) return envoyer(response, 401, { message: 'Connexion requise.' });
    let body;
    try {
      body = await lireCorps(request);
    } catch (error) {
      return envoyer(response, 400, { message: error.message });
    }

    if (url.pathname === '/groups') {
      const nom = typeof body.nom === 'string' ? body.nom.trim() : '';
      if (!nom) return envoyer(response, 400, { message: 'Le nom du groupe est requis.' });
      if (groupeParMembre.get(utilisateur.id)) {
        return envoyer(response, 409, { message: 'Vous avez déjà un groupe.' });
      }
      const id = randomBytes(12).toString('hex');
      database.prepare('INSERT INTO groupes (id, nom, proprietaire_id) VALUES (?, ?, ?)')
        .run(id, nom, utilisateur.id);
      database.prepare('INSERT INTO membres_groupe (groupe_id, utilisateur_id) VALUES (?, ?)')
        .run(id, utilisateur.id);
      return envoyer(response, 201, {
        groupe: { id, nom, proprietaireId: utilisateur.id, membres: membresParGroupe.all(id) },
      });
    }

    if (url.pathname === '/notifications/device') {
      const pushToken = typeof body.pushToken === 'string' ? body.pushToken.trim() : '';
      if (!pushToken.startsWith('ExponentPushToken[') && !pushToken.startsWith('ExpoPushToken[')) {
        return envoyer(response, 400, { message: 'Token Expo invalide.' });
      }
      database.prepare(`INSERT INTO appareils_notifications (utilisateur_id, push_token)
        VALUES (?, ?) ON CONFLICT(push_token) DO UPDATE SET utilisateur_id = excluded.utilisateur_id,
        date_maj = CURRENT_TIMESTAMP`).run(utilisateur.id, pushToken);
      return envoyer(response, 200, { ok: true });
    }

    const groupe = groupeParMembre.get(utilisateur.id);
    if (!groupe) return envoyer(response, 404, { message: 'Aucun groupe associé au compte.' });

    if (url.pathname === '/groups/current/members') {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const membre = utilisateurParEmail.get(email);
      if (!membre) return envoyer(response, 404, { message: 'Aucun compte trouvé avec cet e-mail.' });
      database.prepare('INSERT OR IGNORE INTO membres_groupe (groupe_id, utilisateur_id) VALUES (?, ?)')
        .run(groupe.id, membre.id);
      return envoyer(response, 200, { membres: membresParGroupe.all(groupe.id) });
    }

    const depenseId = String(body.id || '').trim();
    const titreDepense = String(body.titre || '').trim();
    const montant = Number(body.montant);
    const devise = String(body.devise || 'MAD').toUpperCase();
    const dateEcheance = body.dateEcheance ? new Date(body.dateEcheance) : null;
    if (!depenseId || !titreDepense || !Number.isFinite(montant) || montant <= 0 || !['MAD', 'EUR'].includes(devise)) {
      return envoyer(response, 400, { message: 'Informations de dépense invalides.' });
    }
    if (dateEcheance && Number.isNaN(dateEcheance.getTime())) {
      return envoyer(response, 400, { message: 'Date limite invalide.' });
    }

    if (dateEcheance) {
      database.prepare(`INSERT INTO rappels_depenses (depense_id, groupe_id, titre, montant, devise, date_echeance)
        VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(depense_id) DO UPDATE SET groupe_id = excluded.groupe_id,
        titre = excluded.titre, montant = excluded.montant, devise = excluded.devise,
        date_echeance = excluded.date_echeance, envoye = 0`)
        .run(depenseId, groupe.id, titreDepense, montant, devise, dateEcheance.toISOString());
    } else {
      database.prepare('DELETE FROM rappels_depenses WHERE depense_id = ?').run(depenseId);
    }

    const dateTexte = dateEcheance ? ` Échéance : ${dateEcheance.toLocaleDateString('fr-FR')}.` : '';
    const notificationsEnvoyees = await envoyerNotificationsGroupe(
      groupe.id,
      'Nouvelle dépense partagée',
      `${utilisateur.nom} : ${titreDepense}, ${montant.toFixed(2)} ${devise}.${dateTexte}`,
      { type: 'expense-created', expenseId: depenseId }
    ).catch((error) => {
      console.error('Envoi de notification impossible :', error.message);
      return false;
    });
    return envoyer(response, 200, { ok: true, notificationsEnvoyees });
  }

  const suppressionMembre = /^\/groups\/current\/members\/([^/]+)$/.exec(url.pathname);
  if (request.method === 'DELETE' && suppressionMembre) {
    const utilisateur = utilisateurConnecte(request);
    if (!utilisateur) return envoyer(response, 401, { message: 'Connexion requise.' });
    const groupe = groupeParMembre.get(utilisateur.id);
    const membreId = decodeURIComponent(suppressionMembre[1]);
    if (!groupe || groupe.proprietaire_id !== utilisateur.id || membreId === groupe.proprietaire_id) {
      return envoyer(response, 403, { message: 'Suppression du membre non autorisée.' });
    }
    database.prepare('DELETE FROM membres_groupe WHERE groupe_id = ? AND utilisateur_id = ?')
      .run(groupe.id, membreId);
    return envoyer(response, 200, { membres: membresParGroupe.all(groupe.id) });
  }

  const suppressionDepense = /^\/groups\/current\/expenses\/([^/]+)$/.exec(url.pathname);
  if (request.method === 'DELETE' && suppressionDepense) {
    const utilisateur = utilisateurConnecte(request);
    if (!utilisateur) return envoyer(response, 401, { message: 'Connexion requise.' });
    const groupe = groupeParMembre.get(utilisateur.id);
    if (!groupe) return envoyer(response, 404, { message: 'Aucun groupe associé au compte.' });
    database.prepare('DELETE FROM rappels_depenses WHERE groupe_id = ? AND depense_id = ?')
      .run(groupe.id, decodeURIComponent(suppressionDepense[1]));
    return envoyer(response, 200, { ok: true });
  }

  if (request.method !== 'POST' || !['/auth/register', '/auth/login'].includes(url.pathname)) {
    return envoyer(response, 404, { message: 'Route introuvable.' });
  }

  let body;
  try {
    body = await lireCorps(request);
  } catch (error) {
    return envoyer(response, 400, { message: error.message });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const motDePasse = typeof body.motDePasse === 'string' ? body.motDePasse : '';
  if (!email || !motDePasse) return envoyer(response, 400, { message: 'E-mail et mot de passe requis.' });

  if (url.pathname === '/auth/register') {
    const nom = typeof body.nom === 'string' ? body.nom.trim() : '';
    if (!nom) return envoyer(response, 400, { message: 'Le nom complet est requis.' });
    if (motDePasse.length < 8) return envoyer(response, 400, { message: 'Le mot de passe doit contenir au moins 8 caractères.' });
    if (utilisateurParEmail.get(email)) return envoyer(response, 409, { message: 'Un compte existe déjà avec cette adresse e-mail.' });

    const utilisateur = { id: randomBytes(16).toString('hex'), nom, email };
    try {
      creerUtilisateur.run(utilisateur.id, nom, email, hasherMotDePasse(motDePasse));
    } catch (error) {
      if (String(error.code).includes('CONSTRAINT')) return envoyer(response, 409, { message: 'Un compte existe déjà avec cette adresse e-mail.' });
      throw error;
    }
    const token = randomBytes(32).toString('hex');
    creerSession.run(token, utilisateur.id);
    return envoyer(response, 201, { utilisateur, token });
  }

  const compte = utilisateurParEmail.get(email);
  if (!compte || !verifierMotDePasse(motDePasse, compte.mot_de_passe_hash)) {
    return envoyer(response, 401, { message: 'Adresse e-mail ou mot de passe incorrect.' });
  }
  const token = randomBytes(32).toString('hex');
  creerSession.run(token, compte.id);
  return envoyer(response, 200, {
    utilisateur: { id: compte.id, nom: compte.nom, email: compte.email },
    token,
  });
}

const server = createServer((request, response) => {
  traiter(request, response).catch((error) => {
    console.error('Erreur API :', error);
    if (!response.headersSent) envoyer(response, 500, { message: 'Erreur interne du serveur.' });
    else response.end();
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Dar API démarrée sur http://0.0.0.0:${port} (SQLite)`);
  const minuteurRappels = setInterval(envoyerRappelsEchus, 30_000);
  minuteurRappels.unref();
  envoyerRappelsEchus();
});

function fermer() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}
process.on('SIGINT', fermer);
process.on('SIGTERM', fermer);
