import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  authApi,
  unwrap,
  setToken,
  getToken,
  clearToken,
  adminNoticeApi,
} from "../../../api/noticeApi";
import { withBase } from "../../../shared/config/basePath";

const BRAND = "#0459F7";
const BRAND_DARK = "#0348C9";
const BRAND_RING = "#CFE0FE"; /* 포커스 링: 반투명 대신 불투명한 옅은 파랑 */
const FF = "'Pretendard Variable','Pretendard',-apple-system,'Noto Sans KR',sans-serif";
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

const ADMIN_ACCOUNT = { email: "admin@pupoo.com", pw: "admin1234" };

/* 어두운 바탕 (Graphite 램프) */
const PAGE_BG = "#141415";
const ON_DARK_2 = "#A1A1A6";
const ON_DARK_3 = "#85858B";
const ON_DARK_1 = "#EDEDED";

/* 흰색 로그인 카드 안에서 쓰는 색 */
const INK = "#171717";
const INK2 = "#525252";
const INK3 = "#737373";
const LINE = "#E5E5E5";
const FIELD_BG = "#F4F4F5";

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(ADMIN_ACCOUNT.email);
  const [password, setPassword] = useState(ADMIN_ACCOUNT.pw);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const from = location.state?.from || "/admin/dashboard";

  useEffect(() => {
    const validate = async () => {
      const token = getToken();
      if (!token) return;
      try {
        await adminNoticeApi.list(1, 1);
        navigate(from, { replace: true });
      } catch { clearToken(); }
    };
    validate();
  }, [from, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError("이메일과 비밀번호를 입력해 주세요"); return; }
    setError(""); setLoading(true);
    try {
      const res = await authApi.login(email, password);
      const data = unwrap(res);
      const token = data?.accessToken || data?.token;
      if (!token) { setError("토큰을 받지 못했어요"); return; }
      setToken(token);
      navigate(from, { replace: true });
    } catch { setError("관리자 계정 정보가 올바르지 않아요"); }
    finally { setLoading(false); }
  };

  const inputStyle = {
    width: "100%", boxSizing: "border-box", height: 44, padding: "0 12px",
    borderRadius: 10, border: `1px solid ${LINE}`, background: FIELD_BG,
    color: INK, fontSize: 15, outline: "none", fontFamily: FF,
    transition: `border-color 150ms ${EASE}, box-shadow 150ms ${EASE}, background-color 150ms ${EASE}`,
  };
  const focusIn = (e) => { e.target.style.borderColor = BRAND; e.target.style.background = "#fff"; e.target.style.boxShadow = `0 0 0 3px ${BRAND_RING}`; };
  const focusOut = (e) => { e.target.style.borderColor = LINE; e.target.style.background = FIELD_BG; e.target.style.boxShadow = "none"; };
  const labelStyle = { display: "block", fontSize: 13, fontWeight: 500, color: INK2, marginBottom: 8 };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG, fontFamily: FF }}>
      <div style={{ width: "100%", maxWidth: 400, margin: "0 20px" }}>
        {/* 로고 */}
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <img src={withBase("/bottom_logo.png")} alt="PuPoo" style={{ height: 40, objectFit: "contain", display: "block", margin: "0 auto" }} />
          <div style={{ fontSize: 14, color: ON_DARK_2, marginTop: 8 }}>
            반려동물 행사 관리 플랫폼
          </div>
        </div>

        {/* 카드 */}
        <form onSubmit={onSubmit} style={{ background: "#FFFFFF", borderRadius: 16, padding: 32, boxShadow: "0 8px 24px rgba(0,0,0,0.24)" }}>
          <h1 style={{ margin: 0, fontSize: 24, lineHeight: "32px", fontWeight: 600, color: INK, textAlign: "center" }}>관리자 로그인</h1>
          <p style={{ margin: "8px 0 24px", fontSize: 14, lineHeight: "20px", color: INK3, textAlign: "center", wordBreak: "keep-all" }}>
            데모 계정이 미리 입력되어 있어요
          </p>

          {error && (
            <div role="alert" style={{ marginBottom: 16, borderRadius: 10, background: "#FEF2F2", border: "1px solid #FECACA", color: "#DC2626", padding: "8px 12px", fontSize: 13, lineHeight: "20px", fontWeight: 500 }}>
              {error}
            </div>
          )}

          <div style={{ marginBottom: 16 }}>
            <label htmlFor="admin-email" style={labelStyle}>이메일</label>
            <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="이메일" style={inputStyle} onFocus={focusIn} onBlur={focusOut} />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label htmlFor="admin-password" style={labelStyle}>비밀번호</label>
            <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="비밀번호" style={inputStyle} onFocus={focusIn} onBlur={focusOut} />
          </div>

          <button type="submit" disabled={loading}
            style={{ width: "100%", height: 48, border: "none", borderRadius: 10, background: loading ? BRAND_DARK : BRAND, color: "#fff", fontSize: 15, fontWeight: 600, cursor: loading ? "wait" : "pointer", fontFamily: FF, transition: `background-color 150ms ${EASE}, transform 120ms ${EASE}` }}
            onMouseEnter={(e) => { if (!loading) e.currentTarget.style.background = BRAND_DARK; }}
            onMouseLeave={(e) => { if (!loading) e.currentTarget.style.background = BRAND; e.currentTarget.style.transform = "none"; }}
            onMouseDown={(e) => { if (!loading) e.currentTarget.style.transform = "scale(0.98)"; }}
            onMouseUp={(e) => { e.currentTarget.style.transform = "none"; }}
          >
            {loading ? "로그인 중…" : "로그인"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: 24 }}>
          <a href={withBase("/")}
            style={{ color: ON_DARK_2, textDecoration: "none", fontSize: 13, transition: `color 150ms ${EASE}` }}
            onMouseEnter={(e) => { e.currentTarget.style.color = ON_DARK_1; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = ON_DARK_2; }}
          >
            ← 사용자 사이트로 돌아가기
          </a>
          <div style={{ marginTop: 8, fontSize: 12, color: ON_DARK_3 }}>© 2026 PuPoo. All rights reserved.</div>
        </div>
      </div>
    </div>
  );
}
