import { tr } from '../i18n/tr';

export const isMauritanianPhone = (phone) => /^[234]\d{7}$/.test(String(phone).trim());

export const validateInstitution = (inst, director) => {
  const errors = [];
  if (!inst.name?.trim()) errors.push(tr('ui.validation.instName'));
  if (!inst.code?.trim()) errors.push(tr('ui.validation.instCode'));
  if (!director.name?.trim()) errors.push(tr('ui.validation.directorName'));
  if (!isMauritanianPhone(director.phone)) {
    errors.push(tr('ui.validation.directorPhone'));
  }
  if (!director.password?.trim()) errors.push(tr('ui.validation.directorPassword'));
  return errors;
};
