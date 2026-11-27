import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { authApi } from "./api/authApi";
import { tokenStore } from "../../../app/http/tokenStore";
import { useAuth } from "./AuthProvider";
import {
  clearAllSocialJoinState,
  setSocialJoinState,
} from "./socialJoinStorage";
import SocialAuthPending from "./SocialAuthPending";
import { appOrigin } from "../../../shared/config/basePath";

const KAKAO_CODE_GUARD_KEY = "kakao_oauth_code_guard";

const isDuplicateCode = (code) => {
  try {
    const raw = sessionStorage.getItem(KAKAO_CODE_GUARD_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    const lastCode = parsed?.code;
    const ts = Number(parsed?.ts || 0);
    return lastCode === code && Date.now() - ts < 60_000;
  } catch {
    return false;
  }
};

const markCodeGuard = (code) => {
  sessionStorage.setItem(
    KAKAO_CODE_GUARD_KEY,
    JSON.stringify({ code, ts: Date.now() }),
  );
};

const clearCodeGuard = (code) => {
  try {
    const raw = sessionStorage.getItem(KAKAO_CODE_GUARD_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed?.code === code) {
      sessionStorage.removeItem(KAKAO_CODE_GUARD_KEY);
    }
  } catch {
    sessionStorage.removeItem(KAKAO_CODE_GUARD_KEY);
  }
};

const clearPendingSocialJoin = () => {
  clearAllSocialJoinState();
};

export default function KakaoCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const redirectUri = `${appOrigin()}/auth/kakao/callback`;

  const resolvePostLoginRedirect = () => {
    const target = sessionStorage.getItem("post_login_redirect") || "/";
    return target.startsWith("/auth/") ? "/" : target;
  };

  useEffect(() => {
    const run = async () => {
      const params = new URLSearchParams(location.search);
      const code = params.get("code");
      const error = params.get("error");

      if (error) {
        navigate("/auth/login", {
          replace: true,
          state: { error: "카카오 인증을 취소했거나 실패했습니다." },
        });
        return;
      }

      if (!code) {
        navigate("/auth/login", {
          replace: true,
          state: { error: "카카오 인증 코드가 없습니다." },
        });
        return;
      }

      if (isDuplicateCode(code)) {
        return;
      }
      markCodeGuard(code);

      clearPendingSocialJoin();

      try {
        const data = await authApi.kakaoLogin({ code, redirectUri });

        if (!data || typeof data.newUser !== "boolean") {
          navigate("/auth/login", {
            replace: true,
            state: { error: "카카오 로그인 응답이 올바르지 않습니다." },
          });
          return;
        }

        if (!data.newUser) {
          const accessToken = data.accessToken;
          if (!accessToken) {
            navigate("/auth/login", {
              replace: true,
              state: { error: "로그인 토큰을 받지 못했습니다." },
            });
            return;
          }

          tokenStore.setAccess(accessToken);
          login();
          clearPendingSocialJoin();

          const redirectTo = resolvePostLoginRedirect();
          sessionStorage.removeItem("post_login_redirect");
          navigate(redirectTo, { replace: true });
          return;
        }

        const uid = data.socialProviderUid ?? "";
        if (!uid) {
          navigate("/auth/login", {
            replace: true,
            state: { error: "카카오 계정 정보를 확인하지 못했습니다." },
          });
          return;
        }

        setSocialJoinState("kakao", {
          providerUid: uid,
          email: data.email ?? "",
          nickname: data.nickname ?? "",
          signupKey: "",
          phone: "",
          step: "FORM",
        });

        tokenStore.clear();
        navigate("/auth/join/kakao", { replace: true });
      } catch (e) {
        clearCodeGuard(code);
        navigate("/auth/login", {
          replace: true,
          state: {
            error:
              e?.response?.data?.message ??
              e?.message ??
              "카카오 로그인 처리에 실패했습니다.",
          },
        });
      }
    };

    run();
  }, [location.search, navigate, login]);

  return <SocialAuthPending provider="kakao" />;
}
