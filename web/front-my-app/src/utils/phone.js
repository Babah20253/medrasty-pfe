/** Normalise un numéro pour comparaison (chiffres uniquement). */
export function normalizePhone(phone) {
  if (!phone) return '';
  return String(phone).replace(/\D/g, '');
}

/** Trouve un parent dont le téléphone correspond. */
export function findParentByPhone(parents, phone) {
  const target = normalizePhone(phone);
  if (!target) return null;
  return parents.find((p) => normalizePhone(p.phone) === target) || null;
}

/** Fusionne les IDs parent avec un parent trouvé par téléphone. */
export function mergeParentIdsByPhone(parentIds, parents, phone) {
  const ids = new Set((parentIds || []).map(Number).filter(Boolean));
  const matched = findParentByPhone(parents, phone);
  if (matched) ids.add(matched.id);
  return [...ids];
}
