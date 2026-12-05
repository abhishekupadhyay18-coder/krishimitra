export function isProfileComplete(user) {
  return Boolean(
    user.mobile && user.state && user.district && user.landSize != null,
  );
}

/** Safe user shape for API responses. Never includes passwordHash/googleId. */
export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    state: user.state,
    district: user.district,
    landSize: user.landSize == null ? null : Number(user.landSize),
    role: user.role,
    approvalStatus: user.approvalStatus,
    authProvider: user.authProvider,
    profileComplete: isProfileComplete(user),
    createdAt: user.createdAt,
  };
}
