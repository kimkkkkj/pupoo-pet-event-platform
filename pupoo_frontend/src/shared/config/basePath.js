// 앱이 올라가는 하위 경로 (예: kgjdev.com/pupoo → "/pupoo", 로컬 개발 → "")
// vite.config.js 의 base(VITE_BASE_PATH) 값이 import.meta.env.BASE_URL 로 들어온다.
export const BASE_PATH = String(import.meta.env.BASE_URL || "/").replace(/\/+$/, "");

const PASS_THROUGH_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

// public 폴더 파일이나 라우터 밖 이동(window.location, <a href>)에 쓰는 절대경로 앞에 BASE_PATH 를 붙인다.
// 외부 URL·data:/blob: 은 그대로 두고, 이미 BASE_PATH 가 붙어 있으면 다시 붙이지 않는다.
export function withBase(path) {
  if (!path) return path;
  const value = String(path);
  if (PASS_THROUGH_RE.test(value)) return value;
  const normalized = value.startsWith("/") ? value : `/${value}`;
  if (!BASE_PATH) return normalized;
  if (normalized === BASE_PATH || normalized.startsWith(`${BASE_PATH}/`)) {
    return normalized;
  }
  return `${BASE_PATH}${normalized}`;
}

// 소셜 로그인 콜백처럼 전체 주소가 필요할 때 쓴다. 예: https://kgjdev.com/pupoo
export function appOrigin() {
  return `${window.location.origin}${BASE_PATH}`;
}
