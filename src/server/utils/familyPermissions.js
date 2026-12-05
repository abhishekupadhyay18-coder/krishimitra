import { FAMILY_PERMISSION_VALUES } from '../../shared/farmConstants.js';

/**
 * What each family permission allows. The family-access routes check these on the SERVER for every request.
 *   VIEW_FARM      read the farm overview and the work history
 *   VIEW_EXPENSES  read income/expense entries and totals
 *   ADD_WORK       add a work-history entry (cannot edit or delete)
 *   VIEW_AI        use the AI assistant about this farm (its answers only use data the person may see)
 */
export const PERMISSION_MATRIX = {
  VIEW_FARM: ['overview:read', 'work:read'],
  VIEW_EXPENSES: ['expenses:read'],
  ADD_WORK: ['work:create'],
  VIEW_AI: ['ai:chat'],
};

export const hasPermission = (granted, permission) =>
  FAMILY_PERMISSION_VALUES.includes(permission) && Array.isArray(granted) && granted.includes(permission);

/** Which parts of the farm data the AI may use for someone with these permissions. */
export const aiVisibility = (granted) => ({
  farm: hasPermission(granted, 'VIEW_FARM'),
  work: hasPermission(granted, 'VIEW_FARM'),
  expenses: hasPermission(granted, 'VIEW_EXPENSES'),
});
