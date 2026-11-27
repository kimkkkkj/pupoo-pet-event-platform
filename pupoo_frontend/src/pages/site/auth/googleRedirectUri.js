import { appOrigin } from "../../../shared/config/basePath";

const DEFAULT_GOOGLE_REDIRECT_URI = "https://www.pupoo.site/auth/google/callback";

export function resolveGoogleRedirectUri() {
  const configured = import.meta.env.VITE_GOOGLE_REDIRECT_URI?.trim();
  if (configured) return configured;

  // 지금 열려 있는 주소 + 앱 경로 기준 (예: https://kgjdev.com/pupoo/auth/google/callback)
  if (typeof window !== "undefined") {
    return `${appOrigin()}/auth/google/callback`;
  }

  return DEFAULT_GOOGLE_REDIRECT_URI;
}
