export const isMauritanianPhone = (phone) => /^[234]\d{7}$/.test(String(phone).trim());

export const validateInstitution = (inst, director) => {
  const errors = [];
  if (!inst.name?.trim()) errors.push('Le nom de l\'institution est requis.');
  if (!inst.code?.trim()) errors.push('Le code institution est requis.');
  if (!director.name?.trim()) errors.push('Le nom du directeur est requis.');
  if (!isMauritanianPhone(director.phone)) {
    errors.push('Téléphone directeur: 8 chiffres commençant par 2, 3 ou 4.');
  }
  if (!director.password?.trim()) errors.push('Le mot de passe directeur est requis.');
  return errors;
};
