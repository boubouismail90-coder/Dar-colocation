const enCentimes = (valeur) => {
  const montant = Number(valeur);
  return Number.isFinite(montant) ? Math.round(montant * 100) : 0;
};

export function calculerPartsDepense(depense, membres = []) {
  const montantOriginal = Number(depense?.montant);
  const tauxChange = Number(depense?.tauxChange);
  const montantMAD = depense?.montantMAD != null && Number.isFinite(Number(depense.montantMAD))
    ? Number(depense.montantMAD)
    : depense?.devise === 'MAD'
      ? montantOriginal
      : depense?.devise !== 'MAD' && Number.isFinite(tauxChange) && tauxChange > 0
        ? montantOriginal * tauxChange
        : NaN;
  if (!Number.isFinite(montantMAD) || montantMAD <= 0) return [];

  const membresValides = Array.isArray(membres)
    ? membres.filter((membre) => membre?.id != null)
    : [];
  const membresParId = new Map(membresValides.map((membre) => [String(membre.id), membre]));
  const participants = Array.isArray(depense.participantsIds)
    ? depense.participantsIds
      .map((id) => membresParId.get(String(id)))
      .filter(Boolean)
    : membresValides;
  const uniques = [...new Map(participants.map((membre) => [String(membre.id), membre])).values()];
  if (uniques.length === 0) return [];

  const totalCentimes = enCentimes(montantMAD);
  const partBase = Math.floor(totalCentimes / uniques.length);
  const reste = totalCentimes % uniques.length;
  return uniques.map((membre, index) => ({
    id: membre.id,
    nom: membre.nom || 'Colocataire',
    montant: (partBase + (index < reste ? 1 : 0)) / 100,
  }));
}

/**
 * Calcule les soldes nets en MAD. Un solde positif signifie que le membre
 * a avancé plus que sa part et doit recevoir de l'argent.
 */
export function calculerSoldes(depenses = [], membres = []) {
  const membresValides = Array.isArray(membres)
    ? membres.filter((membre) => membre?.id != null)
    : [];
  const depensesValides = Array.isArray(depenses) ? depenses : [];
  const soldes = membresValides.map((membre) => ({
    id: membre.id,
    nom: membre.nom || 'Colocataire',
    totalPayeCentimes: 0,
    partCentimes: 0,
  }));

  if (soldes.length === 0) return [];

  depensesValides.forEach((depense) => {
    const montantOriginal = Number(depense?.montant);
    const tauxChange = Number(depense?.tauxChange);
    const montantMAD = depense?.montantMAD != null && Number.isFinite(Number(depense.montantMAD))
      ? Number(depense.montantMAD)
      : depense?.devise === 'MAD'
        ? montantOriginal
      : depense?.devise !== 'MAD' && Number.isFinite(tauxChange) && tauxChange > 0
          ? montantOriginal * tauxChange
          : NaN;
    if (!Number.isFinite(montantMAD) || montantMAD <= 0) return;

    const payeur = soldes.find((membre) => String(membre.id) === String(depense.payeurId));
    if (!payeur) return;

    let participants;
    if (Array.isArray(depense.participantsIds)) {
      participants = depense.participantsIds
        .map((id) => soldes.find((membre) => String(membre.id) === String(id)))
        .filter(Boolean);
    } else {
      // Les anciennes dépenses n’avaient pas de sélection de participants.
      participants = soldes;
    }

    const uniques = [...new Map(participants.map((membre) => [String(membre.id), membre])).values()];
    // Une dépense sans participant ne change pas les soldes.
    if (uniques.length === 0) return;

    const totalCentimes = enCentimes(montantMAD);
    const partBase = Math.floor(totalCentimes / uniques.length);
    const reste = totalCentimes % uniques.length;

    payeur.totalPayeCentimes += totalCentimes;
    uniques.forEach((participant, index) => {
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

/** Transforme les soldes nets en virements concrets, en minimisant leur nombre. */
export function calculerRemboursements(soldes = []) {
  const crediteurs = soldes
    .filter((membre) => Number(membre.solde) > 0.009)
    .map((membre) => ({ membre, centimes: enCentimes(membre.solde) }))
    .sort((a, b) => b.centimes - a.centimes);
  const debiteurs = soldes
    .filter((membre) => Number(membre.solde) < -0.009)
    .map((membre) => ({ membre, centimes: enCentimes(Math.abs(membre.solde)) }))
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
