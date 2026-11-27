import { NaverBrandMark } from "../../../../shared/ui/NaverBrandMark";

/**
 * 소셜 회원가입 화면 (카카오·구글·네이버 공통)
 * 가입 로직은 각 페이지가 갖고, 이 컴포넌트는 화면만 그린다.
 */

const KakaoMark = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#191919" d="M12 3C6.48 3 2 6.48 2 10.5c0 2.73 1.82 5.14 4.52 6.49-.2.74-.73 2.68-.84 3.11-.13.52.19.51.4.37.16-.11 2.67-1.8 3.75-2.54.39.06.79.09 1.17.09 5.52 0 10-3.48 10-7.5S17.52 3 12 3z" />
  </svg>
);

const GoogleMark = () => (
  <svg width="14" height="14" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.677 32.91 29.243 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.061 0 5.854 1.154 7.97 3.042l5.657-5.657C34.046 6.053 29.27 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.061 0 5.854 1.154 7.97 3.042l5.657-5.657C34.046 6.053 29.27 4 24 4c-7.732 0-14.41 4.386-17.694 10.691z" />
    <path fill="#4CAF50" d="M24 44c5.184 0 9.88-1.977 13.409-5.193l-6.191-5.238C29.211 35.091 26.715 36 24 36c-5.217 0-9.645-3.063-11.273-7.484l-6.525 5.03C9.435 39.556 16.216 44 24 44z" />
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-1.056 2.89-3.207 5.259-6.085 6.57l.003-.002 6.191 5.238C36.973 37.342 44 31.245 44 24c0-1.341-.138-2.65-.389-3.917z" />
  </svg>
);

const PROVIDERS = {
  kakao: { name: "카카오", badgeBg: "#FEE500", mark: <KakaoMark />, btnBg: "#FEE500", btnColor: "#191919", btnHover: "#F2D900" },
  google: { name: "구글", badgeBg: "#FFFFFF", mark: <GoogleMark />, btnBg: "#191919", btnColor: "#FFFFFF", btnHover: "#000000" },
  naver: {
    name: "네이버",
    badgeBg: "#03C75A",
    mark: <NaverBrandMark size={14} rounded={0} background="transparent" color="#FFFFFF" />,
    btnBg: "#03C75A",
    btnColor: "#FFFFFF",
    btnHover: "#02B350",
  },
};

const css = `
  /* 헤더 아래 남은 화면의 세로 가운데에 놓아 위아래 여백을 맞춘다 */
  .sj { min-height: 100vh; display: flex; flex-direction: column; justify-content: center; background: #fff; color: #111827;
        font-family: 'Pretendard Variable', 'Pretendard', 'Noto Sans KR', -apple-system, sans-serif;
        padding: calc(var(--pupoo-site-header-offset, 92px) + 48px) 20px 48px; }
  .sj *, .sj *::before, .sj *::after { box-sizing: border-box; font-family: inherit; }
  .sj-box { width: 100%; max-width: 400px; margin: 0 auto; }
  .sj-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
  .sj-via { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: #4b5563; }
  .sj-badge { width: 22px; height: 22px; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; }
  .sj-badge.google { box-shadow: inset 0 0 0 1px #e5e7eb; }
  .sj-step { font-size: 13px; font-weight: 600; color: #9ca3af; font-variant-numeric: tabular-nums; }
  .sj-title { margin: 0 0 32px; font-size: 26px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.35; word-break: keep-all; }
  .sj-field + .sj-field { margin-top: 22px; }
  .sj-label { display: flex; align-items: baseline; gap: 6px; margin-bottom: 8px; font-size: 14px; font-weight: 700; color: #374151; }
  .sj-label small { font-size: 13px; font-weight: 500; color: #9ca3af; }
  .sj-input { width: 100%; height: 52px; padding: 0 16px; border: 1px solid #d1d5db; border-radius: 10px; background: #fff;
              font-size: 16px; font-weight: 500; color: #111827; caret-color: #111827; outline: none; transition: border-color .15s, box-shadow .15s; }
  .sj-input:hover:not(:disabled) { border-color: #9ca3af; }
  .sj-input:focus { border-color: #111827; box-shadow: inset 0 0 0 1px #111827; }
  .sj-input:disabled { background: #f9fafb; color: #6b7280; border-color: #e5e7eb; }
  .sj-input.otp { font-size: 20px; font-weight: 700; letter-spacing: 6px; }
  .sj-help { margin: 8px 0 0; font-size: 13.5px; line-height: 1.5; color: #6b7280; }
  .sj-error { margin: 16px 0 0; font-size: 14px; font-weight: 600; line-height: 1.5; color: #dc2626; }
  .sj-primary { width: 100%; height: 54px; margin-top: 32px; border: none; border-radius: 10px; font-size: 16px; font-weight: 800; cursor: pointer; transition: background .15s; }
  .sj-primary:disabled { background: #e5e7eb !important; color: #9ca3af !important; cursor: not-allowed; }
  .sj-sub { display: block; margin: 18px auto 0; padding: 4px; border: none; background: none; font-size: 14px; font-weight: 600; color: #6b7280; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
  .sj-sub:hover:not(:disabled) { color: #111827; }
  .sj-sub:disabled { opacity: .5; cursor: default; }
  .sj-loading { padding: 80px 0; text-align: center; font-size: 15px; color: #6b7280; }
  @media (max-width: 640px) {
    .sj { justify-content: flex-start; padding: calc(var(--pupoo-site-header-offset, 72px) + 32px) 20px 40px; }
    .sj-title { font-size: 23px; margin-bottom: 28px; }
  }
`;

export default function SocialJoinForm({
  provider,
  step, // "INIT" | "FORM" | "OTP"
  loading,
  error,
  email,
  onEmailChange,
  emailLocked,
  nickname,
  onNicknameChange,
  phone,
  onPhoneChange,
  otpCode,
  onOtpChange,
  canSendOtp,
  canVerify,
  onSendOtp,
  onVerify,
  onEditInfo,
  onCancel,
}) {
  const p = PROVIDERS[provider] ?? PROVIDERS.kakao;
  const emailEmpty = !(email || "").trim();
  const btnStyle = { background: p.btnBg, color: p.btnColor };
  const hover = (e, on) => {
    if (!e.currentTarget.disabled) e.currentTarget.style.background = on ? p.btnHover : p.btnBg;
  };

  return (
    <div className="sj">
      <style>{css}</style>
      <div className="sj-box">
        {step === "INIT" ? (
          <div className="sj-loading" role="status">{p.name} 계정 정보를 확인하고 있어요.</div>
        ) : (
          <>
            <div className="sj-top">
              <span className="sj-via">
                <span className={`sj-badge ${provider}`} style={{ background: p.badgeBg }}>{p.mark}</span>
                {p.name}로 가입
              </span>
              <span className="sj-step">{step === "OTP" ? "2" : "1"} / 2</span>
            </div>

            {step === "FORM" ? (
              <form onSubmit={(e) => { e.preventDefault(); if (canSendOtp) onSendOtp(); }} noValidate>
                <h1 className="sj-title">가입 정보를 입력해 주세요</h1>

                <div className="sj-field">
                  <label className="sj-label" htmlFor="sj-email">
                    이메일{emailLocked ? <small>{p.name} 계정 이메일</small> : null}
                  </label>
                  <input
                    id="sj-email"
                    className="sj-input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => onEmailChange(e.target.value)}
                    disabled={loading || emailLocked}
                    autoFocus={!emailLocked && emailEmpty}
                  />
                  {!emailLocked && emailEmpty ? (
                    <p className="sj-help">{p.name}에서 이메일을 받지 못했어요. 사용할 이메일을 입력해 주세요.</p>
                  ) : null}
                </div>

                <div className="sj-field">
                  <label className="sj-label" htmlFor="sj-nick">닉네임<small>선택</small></label>
                  <input
                    id="sj-nick"
                    className="sj-input"
                    autoComplete="nickname"
                    value={nickname}
                    onChange={(e) => onNicknameChange(e.target.value)}
                    disabled={loading}
                  />
                </div>

                <div className="sj-field">
                  <label className="sj-label" htmlFor="sj-phone">휴대폰 번호</label>
                  <input
                    id="sj-phone"
                    className="sj-input"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => onPhoneChange(e.target.value)}
                    disabled={loading}
                    autoFocus={emailLocked || !emailEmpty}
                  />
                  <p className="sj-help">숫자만 입력해 주세요. 본인 확인용 인증번호를 보내드려요.</p>
                </div>

                {error ? <p className="sj-error" role="alert">{error}</p> : null}

                <button
                  type="submit"
                  className="sj-primary"
                  style={btnStyle}
                  disabled={!canSendOtp}
                  onMouseEnter={(e) => hover(e, true)}
                  onMouseLeave={(e) => hover(e, false)}
                >
                  {loading ? "보내는 중…" : "인증번호 받기"}
                </button>
                <button type="button" className="sj-sub" onClick={onCancel} disabled={loading}>로그인으로 돌아가기</button>
              </form>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); if (canVerify) onVerify(); }} noValidate>
                <h1 className="sj-title">인증번호를 입력해 주세요</h1>

                <div className="sj-field">
                  <label className="sj-label" htmlFor="sj-otp">인증번호</label>
                  <input
                    id="sj-otp"
                    className="sj-input otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => onOtpChange(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                    disabled={loading}
                    autoFocus
                  />
                  <p className="sj-help">{phone ? `${phone}(으)로 보낸 6자리 숫자예요.` : "문자로 받은 6자리 숫자예요."}</p>
                </div>

                {error ? <p className="sj-error" role="alert">{error}</p> : null}

                <button
                  type="submit"
                  className="sj-primary"
                  style={{ background: "#191919", color: "#fff" }}
                  disabled={!canVerify}
                >
                  {loading ? "가입하는 중…" : "가입 완료"}
                </button>
                <button type="button" className="sj-sub" onClick={onEditInfo} disabled={loading}>번호 다시 입력하기</button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
