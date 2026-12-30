// Convertit un montant en centimes (entier) pour éviter les erreurs d'arrondi
// des nombres décimaux en JavaScript (ex : 0.1 + 0.2 = 0.30000000000000004).
function enCentimes(valeur) {
  const montant = Number(valeur);
  return Number.isFinite(montant) ? Math.round(montant * 100) : 0;
}

// Retourne le montant d'une dépense exprimé en MAD (devise de référence).
function montantEnMAD(depense) {
  if (depense?.montantMAD != null && Number.isFinite(Number(depense.montantMAD))) {
    return Number(depense.montantMAD);
  }
  const montant = Number(depense?.montant);
  if (depense?.devise === 'MAD') return montant;

  const taux = Number(depense?.tauxChange);
  if (depense?.devise !== 'MAD' && Number.isFinite(taux) && taux > 0) {
    return montant * taux;
  }
  return NaN;
}

// Retourne la liste des participants valides et sans doublons pour une dépense.
function obtenirParticipantsUniques(depense, membres) {
  const membresParId = new Map(membres.map((m) => [String(m.id), m]));

  // Les anciennes dépenses sans participantsIds sont partagées entre tous.
  const listeBrute = Array.isArray(depense.participantsIds)
    ? depense.participantsIds.map((id) => membresParId.get(String(id))).filter(Boolean)
    : membres;

  return [...new Map(listeBrute.map((m) => [String(m.id), m])).values()];
}

// Calcule la part individuelle (en MAD) de chaque participant pour une dépense.
export function calculerPartsDepense(depense, membres = []) {
  const montantMAD = montantEnMAD(depense);
  if (!Number.isFinite(montantMAD) || montantMAD <= 0) return [];

  const membresValides = Array.isArray(membres)
    ? membres.filter((m) => m?.id != null)
    : [];
  const participants = obtenirParticipantsUniques(depense, membresValides);
  if (participants.length === 0) return [];

  // Répartit les centimes restants (1 centime aux premiers) pour que la somme
  // des parts soit exactement égale au montant total.
  const totalCentimes = enCentimes(montantMAD);
  const partBase = Math.floor(totalCentimes / participants.length);
  const reste = totalCentimes % participants.length;

  return participants.map((membre, index) => ({
    id: membre.id,
    nom: membre.nom || 'Colocataire',
    montant: (partBase + (index < reste ? 1 : 0)) / 100,
  }));
}

// Calcule le solde net en MAD de chaque membre :
// solde > 0 : le membre doit recevoir de l'argent.
// solde < 0 : le membre doit rembourser de l'argent.
export function calculerSoldes(depenses = [], membres = []) {
  const membresValides = Array.isArray(membres)
    ? membres.filter((m) => m?.id != null)
    : [];
  if (membresValides.length === 0) return [];

  const soldes = membresValides.map((membre) => ({
    id: membre.id,
    nom: membre.nom || 'Colocataire',
    totalPayeCentimes: 0,
    partCentimes: 0,
  }));

  const listeDepenses = Array.isArray(depenses) ? depenses : [];

  listeDepenses.forEach((depense) => {
    const montantMAD = montantEnMAD(depense);
    if (!Number.isFinite(montantMAD) || montantMAD <= 0) return;

    const payeur = soldes.find((m) => String(m.id) === String(depense.payeurId));
    if (!payeur) return;

    const participants = obtenirParticipantsUniques(depense, soldes);
    if (participants.length === 0) return;

    const totalCentimes = enCentimes(montantMAD);
    const partBase = Math.floor(totalCentimes / participants.length);
    const reste = totalCentimes % participants.length;

    payeur.totalPayeCentimes += totalCentimes;
    participants.forEach((participant, index) => {
      participant.partCentimes += partBase + (index < reste ? 1 : 0);
    });
  });

  return soldes.map((membre) => ({
    id: membre.id,
    nom: membre.nom,
    totalPaye: membre.totalPayeCentimes / 100,
    part: membre.partCentimes / 100,
    solde: (membre.totalPayeCentimes - membre.partCentimes) / 100,
  }));
}

// Transforme les soldes nets en liste de virements ("Qui rembourse qui ?")
// en faisant correspondre les plus gros débiteurs aux plus gros créditeurs.
export function calculerRemboursements(soldes = []) {
  const crediteurs = soldes
    .filter((m) => Number(m.solde) > 0.009)
    .map((m) => ({ membre: m, centimes: enCentimes(m.solde) }))
    .sort((a, b) => b.centimes - a.centimes);

  const debiteurs = soldes
    .filter((m) => Number(m.solde) < -0.009)
    .map((m) => ({ membre: m, centimes: enCentimes(Math.abs(m.solde)) }))
    .sort((a, b) => b.centimes - a.centimes);

  const remboursements = [];
  let i = 0;
  let j = 0;

  while (i < debiteurs.length && j < crediteurs.length) {
    const centimes = Math.min(debiteurs[i].centimes, crediteurs[j].centimes);
    if (centimes > 0) {
      remboursements.push({
        de: debiteurs[i].membre,
        vers: crediteurs[j].membre,
        montant: centimes / 100,
      });
    }
    debiteurs[i].centimes -= centimes;
    crediteurs[j].centimes -= centimes;
    if (debiteurs[i].centimes === 0) i += 1;
    if (crediteurs[j].centimes === 0) j += 1;
  }

  return remboursements;
}
