export const EXPENSE_CATEGORIES = [
  "Seeds",
  "Fertilizer",
  "Labour",
  "Irrigation",
  "Machinery",
  "Transport",
  "Other",
];
export const INCOME_CATEGORIES = ["Crop Sale", "Other"];
export const WORK_TYPES = [
  "Sowing",
  "Irrigation",
  "Fertilizer",
  "Pesticide",
  "Weeding",
  "Harvesting",
  "Other",
];

export const FAMILY_PERMISSIONS = [
  { value: "VIEW_FARM", label: "View farm details" },
  { value: "VIEW_EXPENSES", label: "View expenses" },
  { value: "ADD_WORK", label: "Add work history" },
  { value: "VIEW_AI", label: "Use AI assistant" },
];
export const FAMILY_PERMISSION_VALUES = FAMILY_PERMISSIONS.map((p) => p.value);
