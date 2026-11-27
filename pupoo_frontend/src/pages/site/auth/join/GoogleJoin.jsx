import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import SocialJoinForm from "./SocialJoinForm";
import { authApi } from "../api/authApi";
import { tokenStore } from "../../../../app/http/tokenStore";
import { useAuth } from "../AuthProvider";
import {
  clearSocialJoinState,
  getSocialJoinState,
  setSocialJoinState,
} from "../socialJoinStorage";
import {
  getSmsRequestErrorMessage,
  normalizeDigits,
  toKoreanPhoneE164,
} from "../../../../features/auth/utils/smsAuth";

const STEP = {
  INIT: "INIT",
  FORM: "FORM",
  OTP: "OTP",
};

const GoogleMark = () => (
  <svg width="28" height="28" viewBox="0 0 48 48">
    <path
      fill="#FFC107"
      d="M43.611 20.083H42V20H24v8h11.303C33.677 32.91 29.243 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.061 0 5.854 1.154 7.97 3.042l5.657-5.657C34.046 6.053 29.27 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
    />
    <path
      fill="#FF3D00"
      d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.061 0 5.854 1.154 7.97 3.042l5.657-5.657C34.046 6.053 29.27 4 24 4c-7.732 0-14.41 4.386-17.694 10.691z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.184 0 9.88-1.977 13.409-5.193l-6.191-5.238C29.211 35.091 26.715 36 24 36c-5.217 0-9.645-3.063-11.273-7.484l-6.525 5.03C9.435 39.556 16.216 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.611 20.083H42V20H24v8h11.303c-1.056 2.89-3.207 5.259-6.085 6.57l6.191 5.238C36.973 37.342 44 31.245 44 24c0-1.341-.138-2.65-.389-3.917z"
    />
  </svg>
);

export default function GoogleJoin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const didInitRef = useRef(false);

  const googleSession = useMemo(
    () =>
      getSocialJoinState("google") || {
        providerUid: "",
        email: "",
        nickname: "",
        tempPassword: "",
        signupKey: "",
        phone: "",
        step: "FORM",
      },
    [],
  );

  const [providerUid] = useState(googleSession.providerUid);
  const [email, setEmail] = useState(googleSession.email);
  const [nickname, setNickname] = useState(googleSession.nickname);
  const [phone, setPhone] = useState(googleSession.phone || "");
  const [step, setStep] = useState(googleSession.step || STEP.INIT);
  const [signupKey, setSignupKey] = useState(googleSession.signupKey || "");
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [tempPassword] = useState(() => {
    const key = "google_temp_password";
    const existing = googleSession.tempPassword || sessionStorage.getItem(key);
    if (existing) return existing;

    const rand = `${crypto.randomUUID()}-${Math.random().toString(36).slice(2)}`;
    const password = rand.replace(/-/g, "").slice(0, 16) + "aA1!";
    sessionStorage.setItem(key, password);
    return password;
  });

  const hasGoogleEmail = !!(googleSession.email || "").trim();
  const emailTrim = (email || "").trim();
  const nickTrim = (nickname || "").trim() || "google_user";
  const phoneDigits = normalizeDigits(phone);
  const phoneE164 = toKoreanPhoneE164(phoneDigits);

  const canSendOtp =
    !loading &&
    step === STEP.FORM &&
    !!providerUid &&
    !!emailTrim &&
    !!phoneE164;

  const canVerify =
    !loading &&
    step === STEP.OTP &&
    !!signupKey &&
    !!phoneE164 &&
    (otpCode || "").trim().length >= 4;

  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;

    if (!providerUid) {
      navigate("/auth/login", { replace: true });
      return;
    }

    setStep(googleSession.signupKey ? STEP.OTP : STEP.FORM);
  }, [googleSession.signupKey, navigate, providerUid]);

  useEffect(() => {
    if (!providerUid) return;
    setSocialJoinState("google", {
      providerUid,
      email,
      nickname,
      tempPassword,
      signupKey,
      phone,
      step,
    });
  }, [email, nickname, phone, providerUid, signupKey, step, tempPassword]);

  const sendOtp = async () => {
    if (!canSendOtp) return;

    setError("");
    setLoading(true);

    try {
      const res = await authApi.signupStart({
        signupType: "SOCIAL",
        socialProvider: "GOOGLE",
        socialProviderUid: providerUid,
        email: emailTrim,
        password: tempPassword,
        nickname: nickTrim,
        phone: phoneE164,
      });

      const key = res?.signupKey;
      if (!key) {
        setError("가입 정보를 확인하지 못했어요. 다시 시도해 주세요.");
        return;
      }

      setSignupKey(key);
      setStep(STEP.OTP);
      setSocialJoinState("google", {
        providerUid,
        email: emailTrim,
        nickname: nickTrim,
        tempPassword,
        signupKey: key,
        phone,
        step: STEP.OTP,
      });

      if (res?.devOtp) {
        setOtpCode(String(res.devOtp));
      }
    } catch (e) {
      setError(getSmsRequestErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const verifyOtpAndComplete = async () => {
    if (!canVerify) return;

    setError("");
    setLoading(true);

    try {
      await authApi.signupVerifyOtp({
        signupKey,
        phone: phoneE164,
        otpCode: (otpCode || "").trim(),
      });

      const res = await authApi.signupComplete({ signupKey });
      const accessToken = res?.accessToken;

      if (!accessToken) {
        setError("회원가입을 완료하지 못했습니다. 다시 시도해 주세요.");
        return;
      }

      tokenStore.setAccess(accessToken);
      login();

      clearSocialJoinState("google");
      sessionStorage.removeItem("post_login_redirect");

      navigate("/", { replace: true });
    } catch (e) {
      setError(
        e?.response?.data?.message ??
          e?.message ??
          "인증번호를 다시 확인해 주세요.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SocialJoinForm
      provider="google"
      step={step}
      loading={loading}
      error={error}
      email={email}
      onEmailChange={setEmail}
      emailLocked={hasGoogleEmail}
      nickname={nickname}
      onNicknameChange={setNickname}
      phone={phone}
      onPhoneChange={(v) => setPhone(normalizeDigits(v))}
      otpCode={otpCode}
      onOtpChange={setOtpCode}
      canSendOtp={canSendOtp}
      canVerify={canVerify}
      onSendOtp={sendOtp}
      onVerify={verifyOtpAndComplete}
      onEditInfo={() => {
        setStep(STEP.FORM);
        setSignupKey("");
        setOtpCode("");
        setError("");
      }}
      onCancel={() => navigate("/auth/login")}
    />
  );
}
