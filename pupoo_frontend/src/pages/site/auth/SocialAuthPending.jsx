import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { withBase } from "../../../shared/config/basePath";
import { NaverBrandMark } from "../../../shared/ui/NaverBrandMark";

/**
 * 소셜 로그인 콜백 대기 화면 (카카오·구글·네이버 공통)
 *
 * - 흰 바탕에 [푸푸 아이콘] ··· [서비스 아이콘] 으로 "어디와 연결 중인지"만 보여 준다.
 * - 대부분 1초 안에 끝나므로 0.3초 뒤에 나타나게 해서 깜빡임을 막는다.
 * - 10초가 넘으면 로그인 화면으로 돌아가는 버튼을 보여 준다.
 */

const SHOW_DELAY_MS = 300;
const SLOW_AFTER_MS = 10_000;

const KakaoMark = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#191919"
      d="M12 3C6.48 3 2 6.48 2 10.5c0 2.73 1.82 5.14 4.52 6.49-.2.74-.73 2.68-.84 3.11-.13.52.19.51.4.37.16-.11 2.67-1.8 3.75-2.54.39.06.79.09 1.17.09 5.52 0 10-3.48 10-7.5S17.52 3 12 3z"
    />
  </svg>
);

const GoogleMark = () => (
  <svg width="28" height="28" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.677 32.91 29.243 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.061 0 5.854 1.154 7.97 3.042l5.657-5.657C34.046 6.053 29.27 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.061 0 5.854 1.154 7.97 3.042l5.657-5.657C34.046 6.053 29.27 4 24 4c-7.732 0-14.41 4.386-17.694 10.691z" />
    <path fill="#4CAF50" d="M24 44c5.184 0 9.88-1.977 13.409-5.193l-6.191-5.238C29.211 35.091 26.715 36 24 36c-5.217 0-9.645-3.063-11.273-7.484l-6.525 5.03C9.435 39.556 16.216 44 24 44z" />
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-1.056 2.89-3.207 5.259-6.085 6.57l.003-.002 6.191 5.238C36.973 37.342 44 31.245 44 24c0-1.341-.138-2.65-.389-3.917z" />
  </svg>
);

const PROVIDERS = {
  kakao: {
    name: "카카오",
    tile: { background: "#FEE500" },
    mark: <KakaoMark />,
  },
  google: {
    name: "구글",
    tile: { background: "#FFFFFF", boxShadow: "inset 0 0 0 1px #E5E7EB" },
    mark: <GoogleMark />,
  },
  naver: {
    name: "네이버",
    tile: { background: "#03C75A" },
    mark: <NaverBrandMark size={30} rounded={0} background="transparent" color="#FFFFFF" />,
  },
};

const TILE = {
  width: 56,
  height: 56,
  borderRadius: 16,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  overflow: "hidden",
  flexShrink: 0,
};

export default function SocialAuthPending({ provider }) {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [slow, setSlow] = useState(false);
  const info = PROVIDERS[provider] ?? PROVIDERS.kakao;

  useEffect(() => {
    const showTimer = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    const slowTimer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(slowTimer);
    };
  }, []);

  return (
    <div className="sap-root" data-visible={visible} role="status" aria-live="polite">
      <div className="sap-pair" aria-hidden="true">
        <div style={TILE}>
          <img src={withBase("/icon-192.png")} alt="" width={56} height={56} />
        </div>
        <div className="sap-dots">
          <span />
          <span />
          <span />
        </div>
        <div style={{ ...TILE, ...info.tile }}>{info.mark}</div>
      </div>

      <p className="sap-title">{info.name} 계정을 확인하고 있어요</p>
      <p className="sap-desc">
        {slow ? "응답이 평소보다 늦어지고 있어요." : "확인이 끝나면 바로 이동해요."}
      </p>

      {slow && (
        <button
          type="button"
          className="sap-back"
          onClick={() => navigate("/auth/login", { replace: true })}
        >
          로그인 화면으로 돌아가기
        </button>
      )}

      <style>{`
        .sap-root {
          position: fixed; inset: 0; z-index: 99999;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          padding: 24px; background: #FFFFFF;
          font-family: 'Pretendard Variable', 'Pretendard', 'Noto Sans KR', -apple-system, sans-serif;
          opacity: 0; transition: opacity .2s ease;
        }
        .sap-root[data-visible="true"] { opacity: 1; }
        .sap-pair { display: flex; align-items: center; gap: 14px; margin-bottom: 28px; }
        .sap-dots { display: flex; gap: 6px; }
        .sap-dots span {
          width: 6px; height: 6px; border-radius: 50%; background: #D1D5DB;
          animation: sap-flow 1.2s ease-in-out infinite;
        }
        .sap-dots span:nth-child(2) { animation-delay: .15s; }
        .sap-dots span:nth-child(3) { animation-delay: .3s; }
        @keyframes sap-flow {
          0%, 60%, 100% { background: #D1D5DB; transform: scale(1); }
          30% { background: #6FA436; transform: scale(1.25); }
        }
        .sap-title { margin: 0 0 6px; font-size: 17px; font-weight: 700; color: #111827; letter-spacing: -0.2px; }
        .sap-desc { margin: 0; font-size: 14px; color: #6B7280; }
        .sap-back {
          margin-top: 20px; height: 44px; padding: 0 20px; border-radius: 12px;
          border: 1px solid #D1D5DB; background: #FFFFFF; color: #374151;
          font-size: 14px; font-weight: 600; font-family: inherit; cursor: pointer;
        }
        .sap-back:hover { border-color: #9CA3AF; color: #111827; }
        @media (prefers-reduced-motion: reduce) {
          .sap-root { transition: none; }
          .sap-dots span { animation: none; background: #9CA3AF; }
        }
      `}</style>
    </div>
  );
}
