export function homeFor(user) {
  if (user.role === "STATE_ADMIN") return "/admin";
  if (user.role === "SUPER_ADMIN") return "/super";
  return "/app";
}
