import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { mypageApi } from "./api/mypageApi";
import {
  notificationApi,
  NOTIFICATION_UNREAD_COUNT_EVENT,
  emitNotificationUnreadCount,
} from "../../../app/http/notificationApi";
import { reviewApi } from "../../../app/http/reviewApi";
import { eventApi } from "../../../app/http/eventApi";
import { interestApi } from "../../../app/http/interestApi";
import PetAvatar from "../../../shared/components/pet/PetAvatar";
import { toPublicAssetUrl } from "../../../shared/utils/publicAssetUrl";
import {
  BellOff, PawPrint, QrCode, CalendarDays, Star, CheckCircle2, Circle,
  PartyPopper, Presentation, Compass, Store, Trophy, Megaphone,
  Cookie, Bath, Scissors, Puzzle, Shirt, HeartPulse,
  GraduationCap, Footprints, Pill, Watch, MoreHorizontal,
  ChevronRight, ChevronLeft, Bell, Heart, Settings, ArrowLeftRight, Ticket,
  AlertCircle,
} from "lucide-react";

const styles = `
  .mp { --ink: #1c1917; --sub: #57534e; --mute: #a8a29e; --line: #e7e5e0; --soft: #f5f5f3; --accent: #5E8F2A; --accent-ink: #4a7420; --accent-soft: #f1f6ea; --warn: #b91c1c;
        background: #fff; min-height: 100vh; color: var(--ink);
        font-family: 'Pretendard Variable', 'Pretendard', 'Noto Sans KR', sans-serif; }
  .mp * { box-sizing: border-box; }
  .mp-wrap { width: min(1200px, calc(100% - 40px)); margin: 0 auto; padding: calc(var(--pupoo-site-header-offset, 92px) + 44px) 0 110px;
             display: grid; grid-template-columns: 216px minmax(0, 1fr); gap: 56px; align-items: start; }

  /* 왼쪽 메뉴 */
  .mp-side { position: sticky; top: calc(var(--pupoo-site-header-offset, 92px) + 24px); }
  .mp-page-title { margin: 0 0 22px; font-size: 26px; font-weight: 800; letter-spacing: -0.03em; }
  .mp-me { padding-bottom: 20px; border-bottom: 2px solid var(--ink); }
  .mp-me-name { font-size: 18px; font-weight: 800; letter-spacing: -0.02em; word-break: keep-all; }
  .mp-me-mail { margin-top: 4px; font-size: 13.5px; color: var(--sub); word-break: break-all; }
  .mp-me-edit { margin-top: 10px; padding: 0; border: none; background: none; font-family: inherit; font-size: 13.5px; font-weight: 600; color: var(--sub); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .mp-me-edit:hover { color: var(--ink); }
  .mp-qr { width: 100%; height: 44px; margin-top: 16px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; border: none; border-radius: 10px; background: var(--accent); color: #fff; font-family: inherit; font-size: 15px; font-weight: 700; cursor: pointer; }
  .mp-qr:hover { background: var(--accent-ink); }
  .mp-menu-group { padding: 18px 0 12px; border-bottom: 1px solid var(--line); }
  .mp-menu-group h3 { margin: 0 0 6px; font-size: 13px; font-weight: 700; color: var(--mute); }
  .mp-menu-item { width: 100%; display: flex; align-items: center; justify-content: space-between; padding: 8px 0; border: none; background: none; font-family: inherit; font-size: 15.5px; font-weight: 600; color: var(--sub); cursor: pointer; text-align: left; }
  .mp-menu-item:hover { color: var(--ink); }
  .mp-menu-item.on { color: var(--accent-ink); font-weight: 800; }
  .mp-menu-item .cnt { font-size: 14px; font-weight: 700; color: var(--mute); font-variant-numeric: tabular-nums; }
  .mp-menu-item .new { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px; background: var(--warn); color: #fff; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; }
  .mp-mtabs { display: none; }

  /* 본문 */
  .mp-main { min-width: 0; }
  .mp-section + .mp-section { margin-top: 52px; }
  .mp-sec-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding-bottom: 12px; border-bottom: 2px solid var(--ink); }
  .mp-sec-title { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
  .mp-sec-title .num { margin-left: 6px; color: var(--accent); }
  .mp-more { border: none; background: none; padding: 0; font-family: inherit; font-size: 14px; font-weight: 600; color: var(--sub); cursor: pointer; display: inline-flex; align-items: center; gap: 2px; white-space: nowrap; }
  .mp-more:hover { color: var(--ink); }
  .mp-hint { margin: 12px 0 0; font-size: 14px; color: var(--sub); }
  .mp-alert { display: flex; gap: 8px; align-items: center; margin-bottom: 20px; padding: 12px 16px; border-radius: 10px; border: 1px solid #efd9c7; background: #fdf6f0; color: #8a4a1c; font-size: 14.5px; font-weight: 600; }

  /* 나의 현황 */
  .mp-summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin-top: 16px; border: 1px solid var(--line); border-radius: 12px; }
  .mp-sum { padding: 18px 22px; border: none; background: none; font-family: inherit; text-align: left; cursor: pointer; }
  .mp-sum + .mp-sum { border-left: 1px solid var(--line); }
  .mp-sum-label { font-size: 14px; font-weight: 600; color: var(--sub); }
  .mp-sum:hover .mp-sum-label { color: var(--ink); }
  .mp-sum-value { margin-top: 4px; font-size: 24px; font-weight: 800; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .mp-sum-value.warn { color: var(--warn); }
  .mp-sum-value small { margin-left: 2px; font-size: 14px; font-weight: 700; color: var(--sub); }

  /* 목록 */
  .mp-list { list-style: none; margin: 0; padding: 0; }
  .mp-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 16px; align-items: center; padding: 18px 0; border-bottom: 1px solid var(--line); }
  .mp-row.with-thumb { grid-template-columns: 60px minmax(0, 1fr) auto; }
  .mp-thumb { width: 60px; height: 80px; border-radius: 6px; object-fit: cover; background: var(--soft); display: block; }
  .mp-row-name { font-size: 16.5px; font-weight: 700; word-break: keep-all; }
  .mp-row-sub { margin-top: 4px; font-size: 14px; color: var(--sub); line-height: 1.5; }
  .mp-row-sub.mute { color: var(--mute); }
  .mp-row-end { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
  .mp-tag { display: inline-block; margin-bottom: 6px; padding: 2px 7px; border: 1px solid currentColor; border-radius: 4px; background: #fff; font-size: 12.5px; font-weight: 700; line-height: 1.5; }
  .mp-tag.ok { color: var(--accent-ink); }
  .mp-tag.wait { color: var(--warn); }
  .mp-tag.off { color: var(--mute); }
  .mp-dday { min-width: 56px; text-align: right; font-size: 16px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .mp-dday.live { color: var(--accent-ink); }
  .mp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 40px; padding: 0 16px; border-radius: 8px; border: 1px solid #d6d3cd; background: #fff; font-family: inherit; font-size: 14px; font-weight: 700; color: var(--ink); cursor: pointer; white-space: nowrap; }
  .mp-btn:hover { border-color: var(--ink); }
  .mp-btn.dark { background: var(--ink); border-color: var(--ink); color: #fff; }
  .mp-btn.dark:hover { background: #000; }
  .mp-btn.sm { height: 34px; padding: 0 12px; font-size: 13.5px; }
  .mp-btn.danger { background: var(--warn); border-color: var(--warn); color: #fff; }
  .mp-btn:disabled { opacity: .5; cursor: default; }
  .mp-link-btn { border: none; background: none; padding: 4px 2px; font-family: inherit; font-size: 14px; font-weight: 600; color: var(--sub); cursor: pointer; }
  .mp-link-btn:hover { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
  .mp-link-btn:disabled { opacity: .5; cursor: default; }
  .mp-empty { padding: 44px 0; text-align: center; font-size: 15px; color: var(--sub); border-bottom: 1px solid var(--line); }
  .mp-empty .mp-btn { margin-top: 14px; }

  .mp-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px; margin-top: 52px; }
  .mp-cols .mp-section + .mp-section { margin-top: 0; }

  /* 반려동물 */
  .mp-pet-row { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 1px solid var(--line); }
  .mp-pets { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; margin-top: 18px; }
  .mp-pet { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 22px 16px 18px; border: 1px solid var(--line); border-radius: 12px; background: #fff; text-align: center; }
  .mp-pet-name { margin-top: 4px; font-size: 17px; font-weight: 800; }
  .mp-pet-info { font-size: 14px; color: var(--sub); }
  .mp-pet-add { justify-content: center; border: 1px dashed #c9c5bd; color: var(--sub); font-family: inherit; font-size: 15px; font-weight: 700; cursor: pointer; min-height: 200px; }
  .mp-pet-add:hover { border-color: var(--ink); color: var(--ink); }

  /* 관심 구독 */
  .mp-sub-title { margin: 28px 0 0; padding-bottom: 10px; border-bottom: 1px solid var(--line); font-size: 16px; font-weight: 800; }
  .mp-int-main { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .mp-int-main svg { flex-shrink: 0; color: var(--sub); }

  /* 구독 설정 창 */
  .mp-dim { position: fixed; inset: 0; z-index: 3000; background: rgba(28, 25, 23, .45); display: flex; align-items: center; justify-content: center; padding: 20px; }
  .mp-dialog { width: min(400px, 100%); padding: 26px 24px 20px; border-radius: 14px; background: #fff; box-shadow: 0 20px 50px rgba(0, 0, 0, .18); }
  .mp-dialog-title { margin: 0 0 6px; font-size: 19px; font-weight: 800; letter-spacing: -0.02em; word-break: keep-all; }
  .mp-dialog-desc { margin: 0 0 18px; font-size: 14.5px; line-height: 1.6; color: var(--sub); word-break: keep-all; }
  .mp-dialog-warn { margin: -6px 0 14px; font-size: 13.5px; font-weight: 600; color: var(--warn); }
  .mp-channels { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 18px; }
  .mp-channel { display: flex; align-items: center; justify-content: center; gap: 6px; height: 44px; border-radius: 8px; border: 1px solid var(--line); font-size: 14.5px; font-weight: 700; color: var(--sub); cursor: pointer; }
  .mp-channel input { width: 16px; height: 16px; accent-color: var(--accent); }
  .mp-channel.on { border-color: var(--ink); color: var(--ink); }
  .mp-dialog-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .mp-toast { position: fixed; left: 50%; bottom: 36px; transform: translateX(-50%); z-index: 3100; display: inline-flex; align-items: center; gap: 8px; padding: 13px 20px; border-radius: 10px; background: var(--ink); color: #fff; font-size: 14.5px; font-weight: 700; box-shadow: 0 10px 30px rgba(0, 0, 0, .2); }
  .mp-toast svg { color: #a3d977; }

  @media (max-width: 900px) {
    .mp-wrap { grid-template-columns: 1fr; gap: 0; width: calc(100% - 32px); padding-top: calc(var(--pupoo-site-header-offset, 72px) + 20px); }
    .mp-side { position: static; }
    .mp-page-title { display: none; }
    .mp-me { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; border-bottom: none; padding-bottom: 0; }
    .mp-me-text { flex: 1; min-width: 0; }
    .mp-qr { width: auto; padding: 0 16px; margin-top: 0; }
    .mp-menu-group { display: none; }
    .mp-mtabs { display: flex; gap: 20px; margin: 18px 0 24px; border-bottom: 1px solid var(--line); overflow-x: auto; scrollbar-width: none; }
    .mp-mtabs::-webkit-scrollbar { display: none; }
    .mp-mtab { position: relative; padding: 12px 0 14px; border: none; background: none; font-family: inherit; font-size: 15.5px; font-weight: 700; color: var(--mute); white-space: nowrap; cursor: pointer; }
    .mp-mtab.on { color: var(--ink); }
    .mp-mtab.on::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: var(--ink); }
    .mp-cols { grid-template-columns: 1fr; gap: 0; margin-top: 0; }
    .mp-cols .mp-section { margin-top: 44px; }
    .mp-summary { grid-template-columns: 1fr 1fr; }
    .mp-sum:nth-child(3) { border-left: none; }
    .mp-sum:nth-child(n + 3) { border-top: 1px solid var(--line); }
    .mp-row.with-thumb { grid-template-columns: 52px minmax(0, 1fr); }
    .mp-row.with-thumb .mp-row-end { grid-column: 2; }
    .mp-thumb { width: 52px; height: 70px; }
  }
`;

const TABS = [
  { key: "overview", label: "내 정보" },
  { key: "events", label: "신청 행사" },
  { key: "history", label: "참여 이력" },
  { key: "notifications", label: "알림" },
];

const REG_STATUS_LABEL = {
  APPLIED: "신청 완료",
  APPROVED: "승인 완료",
  CANCELLED: "취소",
  REJECTED: "거절",
};

const REFUND_STATUS_LABEL = {
  REQUESTED: "환불 요청",
  APPROVED: "환불 승인",
  REJECTED: "환불 거절",
  REFUNDED: "환불 완료",
};

const PET_BREED_LABEL = {
  DOG: "강아지",
  CAT: "고양이",
  OTHER: "기타",
};

const PET_WEIGHT_LABEL = {
  XS: "초소형",
  S: "소형",
  M: "중형",
  L: "대형",
  XL: "초대형",
};

const INTEREST_NAME_LABEL = {
  EVENT: "행사",
  SESSION: "세션",
  EXPERIENCE: "체험",
  BOOTH: "부스",
  CONTEST: "콘테스트",
  NOTICE: "공지",
  SNACK: "간식",
  BATH_SUPPLIES: "목욕용품",
  GROOMING: "미용",
  TOY: "장난감",
  CLOTHING: "의류",
  HEALTH: "건강",
  TRAINING: "훈련",
  WALK: "산책",
  SUPPLEMENTS: "영양제",
  ACCESSORIES: "액세서리",
  OTHERS: "기타",
};

const INTEREST_ICON = {
  EVENT: PartyPopper,
  SESSION: Presentation,
  EXPERIENCE: Compass,
  BOOTH: Store,
  CONTEST: Trophy,
  NOTICE: Megaphone,
  SNACK: Cookie,
  BATH_SUPPLIES: Bath,
  GROOMING: Scissors,
  TOY: Puzzle,
  CLOTHING: Shirt,
  HEALTH: HeartPulse,
  TRAINING: GraduationCap,
  WALK: Footprints,
  SUPPLEMENTS: Pill,
  ACCESSORIES: Watch,
  OTHERS: MoreHorizontal,
};

// 관심 구독: 주제마다 무엇을 알려주는지 한 줄 설명
const INTEREST_DESC = {
  EVENT: "새 행사가 열리거나 참가 신청이 시작되면 알려줘요",
  SESSION: "연사 강연·세미나 일정이 올라오면 알려줘요",
  EXPERIENCE: "반려동물과 함께하는 체험 프로그램 소식을 보내드려요",
  BOOTH: "행사장 부스와 참여 브랜드 소식을 보내드려요",
  CONTEST: "콘테스트 참가 모집과 투표 시작을 알려줘요",
  NOTICE: "운영 공지와 일정 변경을 빠르게 알려줘요",
  SNACK: "간식 신제품과 할인 소식을 보내드려요",
  BATH_SUPPLIES: "샴푸·목욕용품 신제품과 할인 소식을 보내드려요",
  GROOMING: "미용·그루밍 관련 소식을 보내드려요",
  TOY: "장난감 신제품 소식을 보내드려요",
  CLOTHING: "반려동물 의류 소식을 보내드려요",
  HEALTH: "건강·병원 관련 소식을 보내드려요",
  TRAINING: "훈련·교육 프로그램 소식을 보내드려요",
  WALK: "산책 용품과 산책 모임 소식을 보내드려요",
  SUPPLEMENTS: "영양제 신제품과 할인 소식을 보내드려요",
  ACCESSORIES: "액세서리 신제품 소식을 보내드려요",
  OTHERS: "그 밖의 반려생활 소식을 보내드려요",
};
const INTEREST_GROUPS = [
  { key: "event", title: "행사 소식", note: "행사·프로그램 일정 알림", names: ["EVENT", "SESSION", "EXPERIENCE", "BOOTH", "CONTEST", "NOTICE"] },
  { key: "goods", title: "반려용품 소식", note: "용품 신제품·할인 알림", names: null },
];
const INTEREST_SAMPLES = [
  { name: "EVENT", text: "부산 펫 페어 참가 신청이 열렸어요" },
  { name: "CONTEST", text: "고양이 민첩성 대회 투표가 시작됐어요" },
  { name: "NOTICE", text: "코리아 펫 엑스포 운영 시간이 바뀌었어요" },
  { name: "SNACK", text: "새로 나온 수제 간식 할인 소식이 있어요" },
];

const SUBSCRIPTION_CHANNEL_OPTIONS = [
  { key: "allowInapp", label: "앱" },
  { key: "allowEmail", label: "이메일" },
  { key: "allowSms", label: "문자" },
];

function fmtDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
}

function fmtDateTime(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}.${m}.${day} ${hh}:${mm}`;
}

function fmtRelative(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return "방금";
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}시간 전`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}일 전`;
  return fmtDateTime(value);
}

function resolveNotificationTargetPath(targetType, targetId) {
  if (targetType === "EVENT") return "/event/current";
  if (targetType === "NOTICE" && targetId != null) {
    return `/community/notice/${targetId}`;
  }
  return null;
}

function getNotificationTargetPath(notification) {
  if (!notification) return null;
  if (notification.canNavigate === false) return null;
  return notification.targetPath || resolveNotificationTargetPath(notification.targetType, notification.targetId);
}

function statusClass(status) {
  const key = String(status || "").toUpperCase();
  if (key === "APPLIED") return "applied";
  if (key === "APPROVED") return "approved";
  if (key === "CANCELLED") return "cancelled";
  if (key === "REFUND_REQUESTED") return "refund-requested";
  if (key === "REFUND_APPROVED") return "refund-approved";
  if (key === "REFUND_REJECTED") return "refund-rejected";
  if (key === "REFUNDED") return "refunded";
  return "rejected";
}

function toInitial(name, email) {
  const source = String(name || "").trim() || String(email || "").trim() || "U";
  return source[0].toUpperCase();
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function formatPetBreed(value) {
  const key = String(value || "").toUpperCase();
  return PET_BREED_LABEL[key] || value || "-";
}

function formatPetWeight(value) {
  const key = String(value || "").toUpperCase();
  return PET_WEIGHT_LABEL[key] || value || "-";
}

function interestLabel(name) {
  return INTEREST_NAME_LABEL[String(name || "").toUpperCase()] || String(name || "기타");
}

function resolveChannelOptions(source, draft) {
  return {
    allowInapp: draft?.allowInapp ?? source?.allowInapp ?? true,
    allowEmail: draft?.allowEmail ?? source?.allowEmail ?? false,
    allowSms: draft?.allowSms ?? source?.allowSms ?? false,
  };
}

function buildRefundMap(rows) {
  return safeArray(rows).reduce((acc, row) => {
    const applyId = row?.eventApplyId;
    if (applyId == null) return acc;
    acc[String(applyId)] = row;
    return acc;
  }, {});
}

function resolveRegistrationStatus(item, refundMap) {
  const refund = refundMap[String(item?.applyId)];
  const refundStatus = String(refund?.status || "").toUpperCase();

  if (refundStatus && REFUND_STATUS_LABEL[refundStatus]) {
    return {
      badgeStatus: refundStatus === "REFUNDED" ? "REFUNDED" : `REFUND_${refundStatus}`,
      label: REFUND_STATUS_LABEL[refundStatus],
    };
  }

  const status = String(item?.status || "").toUpperCase();
  return {
    badgeStatus: status,
    label: REG_STATUS_LABEL[status] || status || "-",
  };
}

export default function MyPage() {
  const navigate = useNavigate();

  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window === "undefined" ? 1440 : window.innerWidth,
  );
  useEffect(() => {
    const sync = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  const isMobile = viewportWidth < 768;

  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Calendar state
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [calSelected, setCalSelected] = useState(now.getDate());

  const [profile, setProfile] = useState(null);
  const [pets, setPets] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [eventMap, setEventMap] = useState({});
  const [participations, setParticipations] = useState([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [deletingInboxIds, setDeletingInboxIds] = useState([]);
  const [movingInboxIds, setMovingInboxIds] = useState([]);
  const [interests, setInterests] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [subscriptionError, setSubscriptionError] = useState("");
  const [subscriptionSavingMap, setSubscriptionSavingMap] = useState({});
  const [channelDraftMap, setChannelDraftMap] = useState({});

  const [qrEventId, setQrEventId] = useState("");
  // 관심 구독 확인 창 { row, confirmUnsub } / 완료 안내
  const [subDialog, setSubDialog] = useState(null);
  const [subToast, setSubToast] = useState("");
  useEffect(() => {
    if (!subToast) return undefined;
    const timer = setTimeout(() => setSubToast(""), 2400);
    return () => clearTimeout(timer);
  }, [subToast]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const handleUnreadCountChange = (event) => {
      const nextCount = Number(event?.detail?.count);
      if (Number.isFinite(nextCount)) {
        setUnreadCount(Math.max(0, nextCount));
      }
    };
    window.addEventListener(
      NOTIFICATION_UNREAD_COUNT_EVENT,
      handleUnreadCountChange,
    );
    return () => {
      window.removeEventListener(
        NOTIFICATION_UNREAD_COUNT_EVENT,
        handleUnreadCountChange,
      );
    };
  }, []);

  const refreshSubscriptions = useCallback(async () => {
    const rows = await interestApi.getMySubscriptions(false);
    setSubscriptions(safeArray(rows));
  }, []);

  const loadEventDetails = useCallback(async (ids) => {
    const eventIds = [...new Set(safeArray(ids).filter(Boolean))];
    if (eventIds.length === 0) return {};

    const results = await Promise.all(
      eventIds.map(async (eventId) => {
        try {
          const res = await eventApi.getEventDetail(eventId);
          return [String(eventId), res?.data?.data || null];
        } catch {
          return [String(eventId), null];
        }
      }),
    );

    return Object.fromEntries(results);
  }, []);

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      setLoading(true);
      setError("");

      const [
        meRes,
        petsRes,
        regRes,
        refundRes,
        visitRes,
        inboxRes,
        unreadRes,
        interestsRes,
        subscriptionsRes,
      ] = await Promise.allSettled([
        mypageApi.getMe(),
        mypageApi.getMyPets(),
        mypageApi.getMyEventRegistrations({ page: 0, size: 200 }),
        mypageApi.getMyRefunds({ page: 0, size: 200 }),
        mypageApi.getMyBoothVisitsGroupedByEvent(),
        notificationApi.getInbox(0, 20),
        notificationApi.getUnreadCount(),
        interestApi.listAll(),
        interestApi.getMySubscriptions(false),
      ]);

      if (!mounted) return;

      const me = meRes.status === "fulfilled" ? meRes.value : null;
      const petRows = safeArray(petsRes.status === "fulfilled" ? petsRes.value : []).sort((a, b) => {
        return Number(a?.petId || 0) - Number(b?.petId || 0);
      });
      const regPage = regRes.status === "fulfilled" ? regRes.value : null;
      const refundPage = refundRes.status === "fulfilled" ? refundRes.value : null;
      const visitGroups = visitRes.status === "fulfilled" ? visitRes.value : [];
      const inboxData = inboxRes.status === "fulfilled" ? inboxRes.value : null;
      const unread = unreadRes.status === "fulfilled" ? Number(unreadRes.value) || 0 : 0;
      const interestRows = interestsRes.status === "fulfilled" ? safeArray(interestsRes.value) : [];
      const subscriptionRows =
        subscriptionsRes.status === "fulfilled"
          ? safeArray(subscriptionsRes.value)
          : [];

      if (me) {
        setProfile({
          userId: me.userId,
          nickname: me.nickname || "회원",
          email: me.email || "-",
          createdAt: me.createdAt,
        });
      } else {
        setProfile({ userId: null, nickname: "회원", email: "-", createdAt: null });
      }

      setPets(petRows);

      const regRows = safeArray(regPage?.content).sort((a, b) => {
        const aa = new Date(a?.appliedAt || 0).getTime();
        const bb = new Date(b?.appliedAt || 0).getTime();
        return bb - aa;
      });
      setRegistrations(regRows);
      setRefunds(safeArray(refundPage?.content));

      const mappedParticipations = safeArray(visitGroups)
        .map((group) => {
          const booths = safeArray(group?.booths);
          const totalVisits = booths.reduce((sum, booth) => sum + (Number(booth?.visitCount) || 0), 0);
          const lastVisitedAt = booths.reduce((latest, booth) => {
            const current = booth?.lastVisitedAt;
            if (!current) return latest;
            if (!latest) return current;
            return new Date(current).getTime() > new Date(latest).getTime() ? current : latest;
          }, null);

          return {
            eventId: group?.eventId,
            eventName: group?.eventName,
            boothCount: booths.length,
            totalVisits,
            lastVisitedAt,
          };
        })
        .filter((item) => item.eventId && item.totalVisits > 0)
        .sort((a, b) => {
          const aa = new Date(a?.lastVisitedAt || 0).getTime();
          const bb = new Date(b?.lastVisitedAt || 0).getTime();
          return bb - aa;
        });
      setParticipations(mappedParticipations);

      const eventIds = [
        ...regRows.map((row) => row?.eventId),
        ...mappedParticipations.map((row) => row?.eventId),
      ];
      const detailMap = await loadEventDetails(eventIds);
      if (!mounted) return;
      setEventMap(detailMap);

      let inboxItems = safeArray(inboxData?.items);
      const inboxTotalPages = Number(inboxData?.totalPages) || 1;
      if (inboxTotalPages > 1) {
        try {
          const rest = await Promise.all(
            Array.from({ length: inboxTotalPages - 1 }, (_, idx) =>
              notificationApi.getInbox(idx + 1, 20),
            ),
          );
          rest.forEach((pageData) => {
            inboxItems.push(...safeArray(pageData?.items));
          });
        } catch {
          // 첫 페이지 데이터는 이미 확보했으므로 추가 페이지 실패는 무시한다.
        }
      }
      setNotifications(inboxItems);
      const nextUnreadCount = Number.isFinite(unread)
        ? unread
        : inboxItems.length;
      setUnreadCount(nextUnreadCount);
      emitNotificationUnreadCount(nextUnreadCount);
      setInterests(interestRows);
      setSubscriptions(subscriptionRows);
      if (
        interestsRes.status === "rejected" ||
        subscriptionsRes.status === "rejected"
      ) {
        setSubscriptionError("구독 정보를 일부 불러오지 못했습니다.");
      } else {
        setSubscriptionError("");
      }

      if (me?.userId != null) {
        try {
          const reviewPage = await reviewApi.list({
            page: 0,
            size: 1,
            searchType: "WRITER",
            keyword: String(me.userId),
          });
          if (!mounted) return;
          const total = Number(reviewPage?.totalElements);
          setReviewCount(Number.isFinite(total) ? total : safeArray(reviewPage?.content).length);
        } catch {
          if (!mounted) return;
          setReviewCount(0);
        }
      } else {
        setReviewCount(0);
      }

      const firstQrEvent = regRows.find((row) => {
        const s = String(row?.status || "").toUpperCase();
        return row?.eventId && s === "APPROVED";
      });
      if (firstQrEvent?.eventId) {
        setQrEventId(String(firstQrEvent.eventId));
      }

      if (
        meRes.status === "rejected" ||
        regRes.status === "rejected" ||
        refundRes.status === "rejected"
      ) {
        setError("일부 데이터를 불러오지 못했습니다. 다시 시도해 주세요.");
      }

      setLoading(false);
    };

    run().catch(() => {
      if (!mounted) return;
      setError("마이페이지 데이터를 불러오는 중 오류가 발생했습니다.");
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [loadEventDetails]);

  const refundMap = useMemo(() => buildRefundMap(refunds), [refunds]);

  const qrCandidates = useMemo(
    () =>
      registrations.filter((item) => {
        const status = String(item?.status || "").toUpperCase();
        return item?.eventId && status === "APPROVED";
      }),
    [registrations],
  );

  const statRequested = registrations.length;
  const statCompleted = participations.length;
  const statQrUsed = participations.reduce(
    (sum, item) => sum + (Number(item?.totalVisits) || 0),
    0,
  );

  const recentRegistrations = useMemo(() => {
    return registrations.slice(0, 3).map((item) => {
      const detail = eventMap[String(item?.eventId)] || {};
      return {
        ...item,
        refundStatus: refundMap[String(item?.applyId)]?.status || null,
        eventName: item?.eventName || detail?.eventName || "행사 정보 없음",
        location: detail?.location || "장소 정보 없음",
        startAt: detail?.startAt,
      };
    });
  }, [eventMap, refundMap, registrations]);

  // Calendar events derived from registrations (real DB data)
  const calEvents = useMemo(() => {
    const events = [];
    registrations.forEach((item) => {
      const detail = eventMap[String(item?.eventId)] || {};
      const status = String(item?.status || "").toUpperCase();
      const startAt = detail?.startAt;
      const endAt = detail?.endAt;
      if (!startAt) return;

      // Add event start date
      const d = new Date(startAt);
      if (Number.isNaN(d.getTime())) return;
      const dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      const hh = String(d.getHours()).padStart(2,"0");
      const mm = String(d.getMinutes()).padStart(2,"0");
      const evName = item?.eventName || detail?.eventName || "행사";
      const statusLabel = status === "APPROVED" ? "승인" : status === "APPLIED" ? "신청" : status === "CANCELLED" ? "취소" : "";
      events.push({
        date: dateStr,
        name: evName,
        time: `${hh}:${mm}`,
        status: statusLabel,
        location: detail?.location || "",
      });

      // If multi-day event, add end date too
      if (endAt) {
        const d2 = new Date(endAt);
        if (!Number.isNaN(d2.getTime())) {
          const dateStr2 = `${d2.getFullYear()}-${String(d2.getMonth()+1).padStart(2,"0")}-${String(d2.getDate()).padStart(2,"0")}`;
          if (dateStr2 !== dateStr) {
            events.push({
              date: dateStr2,
              name: `${evName} (마감)`,
              time: `${String(d2.getHours()).padStart(2,"0")}:${String(d2.getMinutes()).padStart(2,"0")}`,
              status: statusLabel,
              location: detail?.location || "",
            });
          }
        }
      }
    });
    return events;
  }, [registrations, eventMap]);

  const participationRows = useMemo(() => {
    return participations.map((item) => {
      const detail = eventMap[String(item?.eventId)] || {};
      return {
        ...item,
        eventName: item?.eventName || detail?.eventName || "행사 정보 없음",
        location: detail?.location || "장소 정보 없음",
      };
    });
  }, [participations, eventMap]);

  const activeSubscriptions = useMemo(
    () =>
      subscriptions.filter(
        (row) => String(row?.status || "").toUpperCase() === "ACTIVE",
      ),
    [subscriptions],
  );

  const activeSubscriptionMap = useMemo(() => {
    const map = new Map();
    activeSubscriptions.forEach((row) => {
      const interestId = Number(row?.interestId);
      if (Number.isFinite(interestId)) {
        map.set(interestId, row);
      }
    });
    return map;
  }, [activeSubscriptions]);

  const availableInterests = useMemo(
    () =>
      interests.filter((row) => {
        const interestId = Number(row?.interestId);
        const isActive = row?.isActive !== false;
        return Number.isFinite(interestId) && isActive && !activeSubscriptionMap.has(interestId);
      }),
    [interests, activeSubscriptionMap],
  );

  const getChannelOptions = useCallback(
    (interestId, source) =>
      resolveChannelOptions(source, channelDraftMap[interestId]),
    [channelDraftMap],
  );

  const setChannelOptions = useCallback((interestId, source, updater) => {
    setChannelDraftMap((prev) => {
      const base = resolveChannelOptions(source, prev[interestId]);
      const next =
        typeof updater === "function" ? updater(base) : updater;
      return {
        ...prev,
        [interestId]: next,
      };
    });
  }, []);

  const openQrCheckin = () => {
    const nextEventId = qrEventId || String(qrCandidates[0]?.eventId || "");
    navigate(
      nextEventId
        ? `/registration/qrcheckin?eventId=${nextEventId}`
        : "/registration/qrcheckin",
    );
  };

  const moveToEventPage = (eventId) => {
    if (!eventId) return;
    navigate(`/program/current`);
  };

  const removeNotificationFromInbox = useCallback((inboxId) => {
    setNotifications((prev) =>
      prev.filter((item) => Number(item?.inboxId) !== Number(inboxId)),
    );
    setUnreadCount((prev) => {
      const next = Math.max(0, (Number(prev) || 0) - 1);
      emitNotificationUnreadCount(next);
      return next;
    });
  }, []);

  const handleDeleteNotification = useCallback(
    async (inboxId) => {
      if (inboxId == null || deletingInboxIds.includes(inboxId)) return;

      setDeletingInboxIds((prev) => [...prev, inboxId]);
      setError("");

      try {
        await notificationApi.delete(inboxId);
        removeNotificationFromInbox(inboxId);
      } catch (e) {
        setError(e?.message || "알림 삭제에 실패했습니다.");
      } finally {
        setDeletingInboxIds((prev) => prev.filter((id) => id !== inboxId));
      }
    },
    [deletingInboxIds, removeNotificationFromInbox],
  );

  const handleMoveNotification = useCallback(
    async (notification) => {
      const inboxId = notification?.inboxId;
      const fallbackPath = resolveNotificationTargetPath(
        notification?.targetType,
        notification?.targetId,
      );
      const targetPath = getNotificationTargetPath(notification) || fallbackPath;

      if (
        inboxId == null ||
        !targetPath ||
        movingInboxIds.includes(inboxId)
      ) {
        return;
      }

      setMovingInboxIds((prev) => [...prev, inboxId]);
      setError("");

      try {
        // 이동은 클릭 API를 사용해 서버에서 읽음 처리 후 목적지 정보를 돌려받는다.
        const res = await notificationApi.click(inboxId);
        removeNotificationFromInbox(inboxId);
        const nextTargetPath =
          resolveNotificationTargetPath(res?.targetType, res?.targetId) || targetPath;
        if (nextTargetPath) navigate(nextTargetPath);
      } catch (e) {
        setError(e?.message || "알림 이동에 실패했습니다.");
      } finally {
        setMovingInboxIds((prev) => prev.filter((id) => id !== inboxId));
      }
    },
    [movingInboxIds, navigate, removeNotificationFromInbox],
  );

  const setSubscriptionSaving = useCallback((interestId, saving) => {
    setSubscriptionSavingMap((prev) => ({
      ...prev,
      [interestId]: saving,
    }));
  }, []);

  const handleSubscribeInterest = useCallback(
    async (interestId, source) => {
      if (interestId == null) return;
      const channelOptions = getChannelOptions(interestId, source);
      setSubscriptionSaving(interestId, true);
      setSubscriptionError("");
      try {
        await interestApi.subscribe({
          interestId,
          ...channelOptions,
        });
        await refreshSubscriptions();
        return true;
      } catch (e) {
        setSubscriptionError(
          e?.response?.data?.message ||
            e?.message ||
            "구독 처리에 실패했습니다.",
        );
        return false;
      } finally {
        setSubscriptionSaving(interestId, false);
      }
    },
    [getChannelOptions, refreshSubscriptions, setSubscriptionSaving],
  );

  const handleUnsubscribeInterest = useCallback(
    async (interestId) => {
      if (interestId == null) return;
      setSubscriptionSaving(interestId, true);
      setSubscriptionError("");
      try {
        await interestApi.unsubscribe(interestId);
        await refreshSubscriptions();
        return true;
      } catch (e) {
        setSubscriptionError(
          e?.response?.data?.message ||
            e?.message ||
            "구독 해지에 실패했습니다.",
        );
        return false;
      } finally {
        setSubscriptionSaving(interestId, false);
      }
    },
    [refreshSubscriptions, setSubscriptionSaving],
  );

  const handleToggleSubscriptionChannel = useCallback(
    async (row, channelKey) => {
      const interestId = Number(row?.interestId);
      if (!Number.isFinite(interestId) || !channelKey) return;

      const currentOptions = getChannelOptions(interestId, row);
      const nextOptions = {
        ...currentOptions,
        [channelKey]: !currentOptions[channelKey],
      };

      setChannelOptions(interestId, row, nextOptions);
      setSubscriptionSaving(interestId, true);
      setSubscriptionError("");

      try {
        await interestApi.updateChannels({
          interestId,
          ...nextOptions,
        });
        await refreshSubscriptions();
      } catch (e) {
        setChannelOptions(interestId, row, currentOptions);
        setSubscriptionError(
          e?.response?.data?.message ||
            e?.message ||
            "알림 채널 변경에 실패했습니다.",
        );
      } finally {
        setSubscriptionSaving(interestId, false);
      }
    },
    [
      getChannelOptions,
      refreshSubscriptions,
      setChannelOptions,
      setSubscriptionSaving,
    ],
  );

  const renderRegistrationItem = (item, clickable = false, isMain = false) => {
    const detail = eventMap[String(item?.eventId)] || {};
    const { badgeStatus, label } = resolveRegistrationStatus(item, refundMap);

    return (
      <div
        className={`mp-item${clickable ? " clickable" : ""}${isMain ? " mp-item-main" : ""}`}
        key={`${item?.applyId}-${item?.eventId}`}
        onClick={clickable ? () => moveToEventPage(item?.eventId) : undefined}
      >
        <div className="mp-item-top">
          <div className="mp-item-title">{item?.eventName || detail?.eventName || "행사 정보 없음"}</div>
          <span className={`mp-badge ${statusClass(badgeStatus)}`}>{label}</span>
        </div>
        <div className="mp-item-meta">
          <span>신청일 {fmtDateTime(item?.appliedAt)}</span>
          <span>일정 {fmtDate(detail?.startAt)}</span>
          <span>{detail?.location || "장소 정보 없음"}</span>
        </div>
      </div>
    );
  };

  const renderNotificationItem = (noti, withAbsoluteTime = false) => {
    const inboxId = noti?.inboxId;
    const isDeleting = deletingInboxIds.includes(inboxId);
    const isMoving = movingInboxIds.includes(inboxId);
    const canMove = Boolean(getNotificationTargetPath(noti));

    return (
      <div className="mp-item" key={inboxId || `${noti?.title}-${noti?.receivedAt}`}>
        <div className="mp-noti-header">
          <div className="mp-noti-title">{noti?.title || "알림"}</div>
          <div className="mp-noti-actions">
            {canMove ? (
              <button
                type="button"
                className="mp-noti-action move"
                onClick={() => handleMoveNotification(noti)}
                disabled={isDeleting || isMoving}
              >
                {isMoving ? "이동 중" : "이동"}
              </button>
            ) : null}
            <button
              type="button"
              className="mp-noti-action delete"
              onClick={() => handleDeleteNotification(inboxId)}
              disabled={isDeleting || isMoving}
            >
              {isDeleting ? "삭제 중" : "삭제"}
            </button>
          </div>
        </div>
        <div className="mp-noti-content">{noti?.content || "-"}</div>
        <div className="mp-noti-time">
          {withAbsoluteTime
            ? `수신 ${fmtDateTime(noti?.receivedAt)}`
            : fmtRelative(noti?.receivedAt)}
        </div>
      </div>
    );
  };

  /* ── 화면 ── */
  const MP_TABS = [
    { key: "overview", label: "한눈에 보기" },
    { key: "events", label: "신청 행사" },
    { key: "history", label: "참여 기록" },
    { key: "pets", label: "반려동물" },
    { key: "notifications", label: "알림", badge: unreadCount },
    { key: "interests", label: "관심 구독" },
  ];

  // 신청 행사: 참가 신청 화면과 같은 말(결제 대기 / 참가 확정)로 보여준다
  const regView = (item) => {
    const detail = eventMap[String(item?.eventId)] || {};
    const { badgeStatus, label } = resolveRegistrationStatus(item, refundMap);
    const tone = badgeStatus === "APPROVED" ? "ok" : badgeStatus === "APPLIED" ? "wait" : "off";
    const text = badgeStatus === "APPROVED" ? "참가 확정" : badgeStatus === "APPLIED" ? "결제 대기" : label;
    const start = detail?.startAt ? new Date(detail.startAt) : null;
    const end = detail?.endAt ? new Date(detail.endAt) : null;
    const nowMs = Date.now();
    let dday = { text: "", cls: "" };
    if (start && end) {
      if (nowMs < start.getTime()) {
        const days = Math.ceil((new Date(start.toDateString()) - new Date(new Date().toDateString())) / 86400000);
        dday = { text: days === 0 ? "D-DAY" : `D-${days}`, cls: "" };
      } else if (nowMs <= end.getTime()) dday = { text: "진행 중", cls: "live" };
      else dday = { text: "종료", cls: "past" };
    }
    return {
      key: `${item?.applyId}-${item?.eventId}`,
      eventId: item?.eventId,
      name: item?.eventName || detail?.eventName || "행사 정보 없음",
      place: detail?.location || "",
      period: detail?.startAt ? `${fmtDate(detail.startAt)} ~ ${fmtDate(detail.endAt)}` : "일정 미정",
      appliedAt: item?.appliedAt,
      image: detail?.imageUrl ? toPublicAssetUrl(detail.imageUrl) : "",
      baseFee: Number(detail?.baseFee ?? 0),
      status: badgeStatus, tone, text, dday,
      endMs: end ? end.getTime() : 0, startMs: start ? start.getTime() : 0,
    };
  };
  const regRows = registrations.map(regView);
  const upcoming = regRows
    .filter((r) => r.tone !== "off" && r.endMs >= Date.now())
    .sort((a, b) => a.startMs - b.startMs)
    .slice(0, 4);

  const goCheckout = (r) => {
    const params = new URLSearchParams({ eventId: String(r.eventId), amount: String(r.baseFee || 0), title: r.name, returnUrl: "/mypage" });
    navigate(`/payment/checkout?${params.toString()}`);
  };

  const regAction = (r) => {
    if (r.status === "APPROVED") return <button type="button" className="mp-btn sm" onClick={() => navigate(`/registration/qrcheckin?eventId=${r.eventId}`)}><QrCode size={16} />입장 QR</button>;
    if (r.status === "APPLIED") return <button type="button" className="mp-btn sm dark" onClick={() => goCheckout(r)}>결제하기</button>;
    return null;
  };

  const notiRow = (noti, absolute = false) => {
    const inboxId = noti?.inboxId;
    const busy = deletingInboxIds.includes(inboxId) || movingInboxIds.includes(inboxId);
    const canMove = Boolean(getNotificationTargetPath(noti));
    return (
      <li className="mp-row" key={inboxId || `${noti?.title}-${noti?.receivedAt}`}>
        <div>
          <div className="mp-row-name" style={{ fontSize: 16 }}>{noti?.title || "알림"}</div>
          {noti?.content ? <div className="mp-row-sub">{noti.content}</div> : null}
          <div className="mp-row-sub" style={{ color: "var(--mute)" }}>{absolute ? fmtDateTime(noti?.receivedAt) : fmtRelative(noti?.receivedAt)}</div>
        </div>
        <div className="mp-row-end">
          {canMove ? <button type="button" className="mp-link-btn" disabled={busy} onClick={() => handleMoveNotification(noti)}>보기</button> : null}
          <button type="button" className="mp-link-btn" disabled={busy} onClick={() => handleDeleteNotification(inboxId)}>삭제</button>
        </div>
      </li>
    );
  };

  const petInfo = (pet) => [formatPetBreed(pet?.petBreed), pet?.petAge != null ? `${pet.petAge}살` : null, formatPetWeight(pet?.petWeight)].filter(Boolean).join(" · ");
  const empty = (title, desc, action) => (
    <div className="mp-empty"><strong>{title}</strong>{desc}{action ? <div style={{ marginTop: 14 }}>{action}</div> : null}</div>
  );

  const waitCount = regRows.filter((r) => r.status === "APPLIED").length;
  const okCount = regRows.filter((r) => r.status === "APPROVED").length;
  const MENU = [
    {
      title: "나의 행사",
      items: [
        { key: "overview", label: "마이페이지 홈" },
        { key: "events", label: "신청 행사", count: regRows.length },
        { key: "history", label: "참여 기록", count: participationRows.length },
      ],
    },
    {
      title: "나의 활동",
      items: [
        { key: "pets", label: "반려동물", count: pets.length },
        { key: "notifications", label: "알림", badge: unreadCount },
        { key: "interests", label: "관심 구독", count: activeSubscriptions.length },
      ],
    },
  ];
  const secHead = (title, count, more) => (
    <div className="mp-sec-head">
      <h2 className="mp-sec-title">{title}{count != null ? <span className="num">{count}</span> : null}</h2>
      {more || null}
    </div>
  );
  const moreBtn = (label, onClick) => (
    <button type="button" className="mp-more" onClick={onClick}>{label}<ChevronRight size={15} /></button>
  );
  const emptyRow = (text, action) => (
    <div className="mp-empty">{text}{action ? <div>{action}</div> : null}</div>
  );
  const regRow = (r, withApplied = false) => (
    <li key={r.key} className="mp-row with-thumb">
      {r.image ? <img className="mp-thumb" src={r.image} alt="" /> : <span className="mp-thumb" />}
      <div>
        <span className={`mp-tag ${r.tone}`}>{r.text}</span>
        <div className="mp-row-name">{r.name}</div>
        <div className="mp-row-sub">{[r.period, r.place].filter(Boolean).join(" · ")}</div>
        {withApplied ? <div className="mp-row-sub mute">신청일 {fmtDateTime(r.appliedAt)}</div> : null}
      </div>
      <div className="mp-row-end">
        {r.dday.text && r.tone !== "off" ? <span className={`mp-dday ${r.dday.cls}`}>{r.dday.text}</span> : null}
        {regAction(r)}
      </div>
    </li>
  );

  return (
    <div className="mp">
      <style>{styles}</style>
      <main className="mp-wrap">
        {/* 왼쪽: 내 정보 + 메뉴 */}
        <aside className="mp-side">
          <h1 className="mp-page-title">마이페이지</h1>
          <div className="mp-me">
            <div className="mp-me-text">
              <div className="mp-me-name">{profile?.nickname || "회원"}님</div>
              <div className="mp-me-mail">{profile?.email || "-"}</div>
              <button type="button" className="mp-me-edit" onClick={() => navigate("/mypage/profile")}>회원정보 수정</button>
            </div>
            <button type="button" className="mp-qr" onClick={openQrCheckin}><QrCode size={17} />내 입장 QR</button>
          </div>
          {MENU.map((group) => (
            <div key={group.title} className="mp-menu-group">
              <h3>{group.title}</h3>
              {group.items.map((it) => (
                <button key={it.key} type="button" className={`mp-menu-item${activeTab === it.key ? " on" : ""}`} onClick={() => setActiveTab(it.key)}>
                  <span>{it.label}</span>
                  {it.badge > 0 ? <span className="new">{it.badge > 99 ? "99+" : it.badge}</span> : it.count != null && !loading ? <span className="cnt">{it.count}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </aside>

        <div className="mp-main">
          {/* 모바일 메뉴 */}
          <nav className="mp-mtabs" aria-label="마이페이지 메뉴">
            {MENU.flatMap((g) => g.items).map((it) => (
              <button key={it.key} type="button" className={`mp-mtab${activeTab === it.key ? " on" : ""}`} onClick={() => setActiveTab(it.key)}>
                {it.key === "overview" ? "홈" : it.label}
              </button>
            ))}
          </nav>

          {error ? <div className="mp-alert"><AlertCircle size={16} />{error}</div> : null}

          {/* 마이페이지 홈 */}
          {activeTab === "overview" ? (
            <>
              <section className="mp-section">
                {secHead("나의 현황")}
                <div className="mp-summary">
                  {[
                    { label: "결제 대기", value: waitCount, unit: "건", warn: waitCount > 0, go: () => setActiveTab("events") },
                    { label: "참가 확정", value: okCount, unit: "건", go: () => setActiveTab("events") },
                    { label: "참여 완료", value: statCompleted, unit: "건", go: () => setActiveTab("history") },
                    { label: "작성 후기", value: reviewCount, unit: "개", go: () => navigate("/community/review") },
                  ].map((s) => (
                    <button key={s.label} type="button" className="mp-sum" onClick={s.go}>
                      <div className="mp-sum-label">{s.label}</div>
                      <div className={`mp-sum-value${s.warn ? " warn" : ""}`}>{loading ? "–" : s.value}<small>{s.unit}</small></div>
                    </button>
                  ))}
                </div>
              </section>

              <section className="mp-section">
                {secHead("예정된 행사", null, moreBtn("전체 보기", () => setActiveTab("events")))}
                {upcoming.length === 0
                  ? emptyRow("예정된 행사가 없습니다.", <button type="button" className="mp-btn sm" onClick={() => navigate("/registration/apply")}>행사 둘러보기</button>)
                  : <ul className="mp-list">{upcoming.map((r) => regRow(r))}</ul>}
              </section>

              <div className="mp-cols">
                <section className="mp-section">
                  {secHead("반려동물", null, moreBtn("관리", () => setActiveTab("pets")))}
                  {pets.length === 0
                    ? emptyRow("등록된 반려동물이 없습니다.", <button type="button" className="mp-btn sm" onClick={() => navigate("/mypage/pets/new")}>반려동물 등록</button>)
                    : pets.slice(0, 3).map((pet) => (
                      <div key={pet?.petId} className="mp-pet-row">
                        <PetAvatar src={pet?.imageUrl} name={pet?.petName} size={44} background="#f1f6ea" iconColor="#5E8F2A" />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="mp-row-name" style={{ fontSize: 15.5 }}>{pet?.petName || "이름 없음"}</div>
                          <div className="mp-row-sub" style={{ marginTop: 2 }}>{petInfo(pet)}</div>
                        </div>
                        <button type="button" className="mp-link-btn" onClick={() => navigate(`/mypage/pets/${pet?.petId}/edit`)}>수정</button>
                      </div>
                    ))}
                </section>

                <section className="mp-section">
                  {secHead("최근 알림", null, moreBtn("전체 보기", () => setActiveTab("notifications")))}
                  {notifications.length === 0
                    ? emptyRow("새 알림이 없습니다.")
                    : <ul className="mp-list">{notifications.slice(0, 3).map((n) => notiRow(n))}</ul>}
                </section>
              </div>
            </>
          ) : null}

          {/* 신청 행사 */}
          {activeTab === "events" ? (
            <section className="mp-section">
              {secHead("신청 행사", regRows.length, moreBtn("신청 내역 조회", () => navigate("/registration/applyhistory")))}
              {waitCount > 0 ? <p className="mp-hint">결제 대기 중인 행사는 결제를 마쳐야 참가가 확정됩니다.</p> : null}
              {regRows.length === 0
                ? emptyRow("신청한 행사가 없습니다.", <button type="button" className="mp-btn sm" onClick={() => navigate("/registration/apply")}>행사 둘러보기</button>)
                : <ul className="mp-list">{regRows.map((r) => regRow(r, true))}</ul>}
            </section>
          ) : null}

          {/* 참여 기록 */}
          {activeTab === "history" ? (
            <section className="mp-section">
              {secHead("참여 기록", participationRows.length)}
              {participationRows.length === 0 ? emptyRow("아직 참여 기록이 없습니다.") : (
                <ul className="mp-list">
                  {participationRows.map((row) => (
                    <li key={`history-${row.eventId}`} className="mp-row">
                      <div>
                        <div className="mp-row-name">{row.eventName}</div>
                        <div className="mp-row-sub">{[row.location, `최근 방문 ${fmtDateTime(row.lastVisitedAt)}`].filter(Boolean).join(" · ")}</div>
                      </div>
                      <div className="mp-row-end" style={{ textAlign: "right" }}>
                        <div>
                          <div className="mp-dday" style={{ minWidth: 0 }}>{row.totalVisits}회</div>
                          <div className="mp-row-sub" style={{ margin: 0 }}>부스 {row.boothCount}곳</div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {/* 반려동물 */}
          {activeTab === "pets" ? (
            <section className="mp-section">
              {secHead("반려동물", pets.length)}
              <div className="mp-pets">
                {pets.map((pet) => (
                  <div key={pet?.petId} className="mp-pet">
                    <PetAvatar src={pet?.imageUrl} name={pet?.petName} size={88} radius={20} background="#f1f6ea" iconColor="#5E8F2A" />
                    <div className="mp-pet-name">{pet?.petName || "이름 없음"}</div>
                    <div className="mp-pet-info">{petInfo(pet)}</div>
                    <button type="button" className="mp-btn sm" style={{ marginTop: 4 }} onClick={() => navigate(`/mypage/pets/${pet?.petId}/edit`)}>정보 수정</button>
                  </div>
                ))}
                <button type="button" className="mp-pet mp-pet-add" onClick={() => navigate("/mypage/pets/new")}>
                  <PawPrint size={24} />반려동물 등록
                </button>
              </div>
            </section>
          ) : null}

          {/* 알림 */}
          {activeTab === "notifications" ? (
            <section className="mp-section">
              {secHead("알림", notifications.length)}
              {notifications.length === 0 ? emptyRow("받은 알림이 없습니다.") : (
                <ul className="mp-list">{notifications.map((n) => notiRow(n, true))}</ul>
              )}
            </section>
          ) : null}

          {/* 관심 구독 */}
          {activeTab === "interests" ? (() => {
            const rows = interests.filter((r) => r?.isActive !== false);
            const nameOf = (r) => String(r?.interestName || "").toUpperCase();
            const eventNames = INTEREST_GROUPS[0].names;
            const grouped = [
              { ...INTEREST_GROUPS[0], rows: rows.filter((r) => eventNames.includes(nameOf(r))) },
              { ...INTEREST_GROUPS[1], rows: rows.filter((r) => !eventNames.includes(nameOf(r))) },
            ].filter((g) => g.rows.length);

            return (
              <section className="mp-section">
                {secHead("관심 구독", activeSubscriptions.length)}
                {subscriptionError ? <div className="mp-alert" style={{ marginTop: 16 }}><AlertCircle size={16} />{subscriptionError}</div> : null}
                {rows.length === 0 ? emptyRow("구독할 수 있는 주제가 없습니다.") : grouped.map((g) => (
                  <div key={g.key}>
                    <h3 className="mp-sub-title">{g.title}</h3>
                    <ul className="mp-list">
                      {g.rows.map((row) => {
                        const interestId = Number(row?.interestId);
                        const on = activeSubscriptionMap.has(interestId);
                        const saving = !!subscriptionSavingMap[interestId];
                        const IconComp = INTEREST_ICON[nameOf(row)] || Star;
                        const open = () => setSubDialog({ row, confirmUnsub: false });
                        return (
                          <li key={interestId} className="mp-row">
                            <div className="mp-int-main">
                              <IconComp size={20} strokeWidth={1.8} />
                              <div style={{ minWidth: 0 }}>
                                <div className="mp-row-name" style={{ fontSize: 15.5 }}>{interestLabel(row?.interestName)}</div>
                                <div className="mp-row-sub" style={{ marginTop: 2 }}>{INTEREST_DESC[nameOf(row)] || "관련 소식을 보내드려요"}</div>
                              </div>
                            </div>
                            <div className="mp-row-end">
                              {on ? (
                                <>
                                  <span className="mp-tag ok" style={{ marginBottom: 0 }}>구독 중</span>
                                  <button type="button" className="mp-link-btn" disabled={saving} onClick={open}>설정</button>
                                </>
                              ) : (
                                <button type="button" className="mp-btn sm" disabled={saving} onClick={open}>구독</button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </section>
            );
          })() : null}
        </div>
      </main>

      {subDialog ? (() => {
        const row = subDialog.row;
        const interestId = Number(row?.interestId);
        const subscribed = activeSubscriptionMap.get(interestId);
        const source = subscribed || row;
        const channels = getChannelOptions(interestId, source);
        const saving = !!subscriptionSavingMap[interestId];
        const label = interestLabel(row?.interestName);
        const IconComp = INTEREST_ICON[String(row?.interestName || "").toUpperCase()] || Star;
        const noChannel = !channels.allowInapp && !channels.allowEmail && !channels.allowSms;
        const toggleChannel = (key) => {
          if (subscribed) handleToggleSubscriptionChannel(subscribed, key);
          else setChannelOptions(interestId, row, { ...channels, [key]: !channels[key] });
        };
        const close = () => { if (!saving) setSubDialog(null); };
        return (
          <div className="mp-dim" onClick={close}>
            <div className="mp-dialog" role="dialog" aria-modal="true" aria-label={`${label} 구독`} onClick={(e) => e.stopPropagation()}>
              {subDialog.confirmUnsub ? (
                <>
                  <h3 className="mp-dialog-title">{label} 구독을 해지할까요?</h3>
                  <p className="mp-dialog-desc">해지하면 {label} 관련 새 소식 알림을 더 이상 받지 않아요. 언제든 다시 구독할 수 있어요.</p>
                  <div className="mp-dialog-actions">
                    <button type="button" className="mp-btn" onClick={() => setSubDialog({ row, confirmUnsub: false })} disabled={saving}>취소</button>
                    <button type="button" className="mp-btn danger" disabled={saving} onClick={async () => {
                      if (await handleUnsubscribeInterest(interestId)) { setSubDialog(null); setSubToast(`${label} 구독을 해지했어요`); }
                    }}>{saving ? "해지 중…" : "구독 해지"}</button>
                  </div>
                </>
              ) : (
                <>
                  <h3 className="mp-dialog-title">{subscribed ? `${label} 구독 중이에요` : `${label} 소식을 받아볼까요?`}</h3>
                  <p className="mp-dialog-desc">{subscribed ? "받는 방법을 바꾸면 바로 저장돼요." : `새 ${label} 소식이 올라오면 알려드려요. 받을 방법을 골라 주세요.`}</p>
                  <div className="mp-channels">
                    {SUBSCRIPTION_CHANNEL_OPTIONS.map((opt) => (
                      <label key={opt.key} className={`mp-channel${channels[opt.key] ? " on" : ""}`}>
                        <input type="checkbox" checked={Boolean(channels[opt.key])} disabled={saving} onChange={() => toggleChannel(opt.key)} />
                        {opt.key === "allowInapp" ? "앱 알림" : opt.label}
                      </label>
                    ))}
                  </div>
                  {noChannel ? <p className="mp-dialog-warn">받을 방법을 하나 이상 골라 주세요.</p> : null}
                  {subscriptionError ? <p className="mp-dialog-warn">{subscriptionError}</p> : null}
                  <div className="mp-dialog-actions">
                    {subscribed ? (
                      <>
                        <button type="button" className="mp-btn" disabled={saving} onClick={() => setSubDialog({ row, confirmUnsub: true })}>구독 해지</button>
                        <button type="button" className="mp-btn dark" disabled={saving} onClick={close}>확인</button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="mp-btn" disabled={saving} onClick={close}>취소</button>
                        <button type="button" className="mp-btn dark" disabled={saving || noChannel} onClick={async () => {
                          if (await handleSubscribeInterest(interestId, row)) { setSubDialog(null); setSubToast(`${label} 구독을 시작했어요`); }
                        }}>{saving ? "구독 중…" : "구독하기"}</button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })() : null}

      {subToast ? <div className="mp-toast" role="status"><CheckCircle2 size={18} />{subToast}</div> : null}
    </div>
  );
}
