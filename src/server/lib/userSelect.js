// Explicit select so passwordHash/googleId never leave the database layer by accident.
// tokenVersion is used only to check that a session token is still valid; it is never sent to clients.
export const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  mobile: true,
  state: true,
  district: true,
  landSize: true,
  role: true,
  approvalStatus: true,
  authProvider: true,
  tokenVersion: true,
  createdAt: true,
};
