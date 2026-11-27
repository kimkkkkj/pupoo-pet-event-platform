import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import SocialJoinForm from "./SocialJoinForm";
import { authApi } from "../api/authApi";
import { tokenStore } from "../../../../app/http/tokenStore";
import { useAuth } from "../AuthProvider";
import { NaverBrandMark } from "../../../../shared/ui/NaverBrandMark";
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

export default function NaverJoin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const didInitRef = useRef(false);

  const naverSession = useMemo(
    () =>
      getSocialJoinState("naver") || {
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

  const [providerUid] = useState(naverSession.providerUid);
  const [email, setEmail] = useState(naverSession.email);
  const [nickname, setNickname] = useState(naverSession.nickname);
  const [phone, setPhone] = useState(naverSession.phone || "");
  const [step, setStep] = useState(naverSession.step || STEP.INIT);
  const [signupKey, setSignupKey] = useState(naverSession.signupKey || "");
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [tempPassword] = useState(() => {
    const key = "naver_temp_password";
    const existing = naverSession.tempPassword || sessionStorage.getItem(key);
    if (existing) return existing;

    const rand = `${crypto.randomUUID()}-${Math.random().toString(36).slice(2)}`;
    const password = rand.replace(/-/g, "").slice(0, 16) + "aA1!";
    sessionStorage.setItem(key, password);
    return password;
  });

  const hasNaverEmail = !!(naverSession.email || "").trim();
  const emailTrim = (email || "").trim();
  const nickTrim = (nickname || "").trim() || "naver_user";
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

    setStep(naverSession.signupKey ? STEP.OTP : STEP.FORM);
  }, [navigate, naverSession.signupKey, providerUid]);

  useEffect(() => {
    if (!providerUid) return;
    setSocialJoinState("naver", {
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
        socialProvider: "NAVER",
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
      setSocialJoinState("naver", {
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

      clearSocialJoinState("naver");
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
      provider="naver"
      step={step}
      loading={loading}
      error={error}
      email={email}
      onEmailChange={setEmail}
      emailLocked={hasNaverEmail}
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
