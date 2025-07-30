// Centralized auth redirect logic
export function redirectBasedOnRole(role: string | undefined) {
  if (!role) {
    window.location.href = "/";
    return;
  }
  
  const redirectMap: Record<string, string> = {
    producer: "/producer/dashboard",
    stakeholder: "/dashboard",
    director: "/dashboard",
    project_manager: "/dashboard",
    hr: "/dashboard",
  };
  
  const redirectUrl = redirectMap[role] || "/";
  
  // Use replace instead of href to avoid history issues
  window.location.replace(redirectUrl);
}

export function getCurrentPath() {
  return window.location.pathname;
}

export function isAuthPage(path: string) {
  return path === "/" || path.includes("/auth") || path.includes("/login") || path.includes("/signup");
}