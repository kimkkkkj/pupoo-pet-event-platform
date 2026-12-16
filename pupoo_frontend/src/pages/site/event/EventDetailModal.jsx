import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { eventApi } from "../../../app/http/eventApi";
import { programApi } from "../../../app/http/programApi";
import { boothApi } from "../../../app/http/boothApi";
import { axiosInstance } from "../../../app/http/axiosInstance";
import { getEventImage } from "../../admin/shared/eventImageStore";
import { tokenStore } from "../../../app/http/tokenStore";
import { normalizeEventTitle } from "../../../shared/utils/eventDisplay";
import { resolveImageUrl } from "../../../shared/utils/publicAssetUrl";
import {
  X,
  MapPin,
  Clock,
  Calendar,
  Users,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  ExternalLink,
  Ticket,
  Share2,
  Bookmark,
  CheckCircle,
  AlertCircle,
  Navigation,
  Train,
  Bus,
  Car,
  Building2,
  Mic2,
  Award,
  Download,
  CreditCard,
} from "lucide-react";

/* styles */
const modalStyles = `
  /* Overlay */
  .evm-overlay {
    position: fixed; inset: 0; z-index: 9999;
    background: rgba(0,0,0,0.45);
    backdrop-filter: blur(6px);
    display: flex; align-items: flex-start; justify-content: center;
    padding: 32px 16px;
    overflow-y: auto;
    opacity: 0;
    transition: opacity 0.25s ease;
  }
  .evm-overlay.open { opacity: 1; }

  /* Modal body */
  .evm-modal {
    width: 100%; max-width: 1040px;
    background: #fff; border-radius: 18px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.06);
    transform: translateY(24px) scale(0.97);
    transition: transform 0.3s cubic-bezier(0.16,1,0.3,1);
    overflow: hidden;
    margin: auto 0;
    max-height: calc(100vh - 64px);
    display: flex;
    flex-direction: row;
  }
  .evm-overlay.open .evm-modal {
    transform: translateY(0) scale(1);
  }

  /* Left poster panel */
  .evm-poster-panel {
    width: 400px;
    flex-shrink: 0;
    background: #f8f9fc;
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
  }
  /* 포스터는 잘리지 않게 전체(contain)로 보여주고, 남는 여백은 같은 포스터를 흐리게 깔아 채운다. */
  .evm-poster-img {
    position: relative; z-index: 1;
    width: 100%;
    height: 100%;
    object-fit: contain;
    filter: drop-shadow(0 10px 24px rgba(0,0,0,0.25));
  }
  .evm-poster-bg {
    position: absolute; inset: 0;
    width: 100%; height: 100%;
    object-fit: cover;
    filter: blur(28px) brightness(0.9) saturate(1.1);
    transform: scale(1.2);
    pointer-events: none;
  }
  .evm-poster-fallback {
    width: 100%; height: 100%;
    background: #90C450;
    display: flex; align-items: center; justify-content: center;
    font-size: 80px;
  }
  /* 포스터 글자를 가리지 않도록 그라데이션 없이 왼쪽 위에 작은 칩으로 띄운다. */
  .evm-poster-overlay {
    position: absolute; top: 14px; left: 14px; z-index: 2;
    display: flex; align-items: center; gap: 6px;
  }
  .evm-poster-overlay .evm-poster-badge { margin-bottom: 0; box-shadow: 0 2px 8px rgba(0,0,0,0.18); }
  .evm-poster-badge {
    display: inline-flex; align-items: center; gap: 5px;
    background: rgba(239,68,68,0.9); color: #fff;
    padding: 3px 10px; border-radius: 100px;
    font-size: 11px; font-weight: 600;
    margin-bottom: 6px; backdrop-filter: blur(4px);
  }
  .evm-poster-badge .ev-live-dot {
    width: 6px; height: 6px; border-radius: 50%; background: #fff;
    animation: ev-pulse 1.4s ease-in-out infinite;
  }
  .evm-poster-category {
    font-size: 11px; font-weight: 600; color: #fff;
    background: rgba(17,24,39,0.55); backdrop-filter: blur(4px);
    padding: 3px 10px; border-radius: 100px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.18);
  }
  .evm-poster-category:empty { display: none; }

  /* Right content panel */
  .evm-right-panel {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    max-height: calc(100vh - 64px);
  }
  .evm-right-header {
    padding: 20px 28px 0;
    flex-shrink: 0;
  }
  .evm-right-title {
    font-size: 26px; font-weight: 600; color: #1F1B16;
    line-height: 1.3; margin: 0 0 4px;
  }
  .evm-right-sub {
    font-size: 15px; color: #A39A8E; font-weight: 500;
    margin-bottom: 16px;
  }
  .evm-topbar-right {
    position: absolute; top: 14px; right: 14px;
    display: flex; gap: 8px; z-index: 2;
  }

  .evm-body-scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .evm-icon-btn {
    width: 34px; height: 34px; border-radius: 50%;
    background: #f8f9fc;
    border: 1px solid #E4DDD0;
    color: #7B7266; display: flex; align-items: center; justify-content: center;
    cursor: pointer; transition: color 0.15s, background-color 0.15s, border-color 0.15s, opacity 0.15s, transform 0.15s;
  }
  .evm-icon-btn:hover { background: #E4DDD0; color: #1F1B16; }

  /* Content */
  .evm-content { padding: 20px 28px 32px; }

  /* Quick info bar */
  .evm-quick-info {
    display: grid; grid-template-columns: repeat(3, 1fr);
    gap: 12px; margin-bottom: 28px;
  }
  .evm-qi-item {
    display: flex; align-items: center; gap: 10px;
    padding: 12px 14px;
    background: #fff; border-radius: 12px;
    border: 1px solid #e9ecef;
    box-shadow: 0 1px 4px rgba(0,0,0,0.05);
  }
  .evm-qi-icon {
    width: 36px; height: 36px; border-radius: 9px;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .evm-qi-label { font-size: 13px; color: #A39A8E; font-weight: 500; }
  .evm-qi-value { font-size: 15px; color: #1F1B16; font-weight: 600; }

  /* 상태 칩 (제목 위) */
  .evm-status-row { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
  .evm-status {
    display: inline-flex; align-items: center; gap: 6px;
    height: 24px; padding: 0 10px; border-radius: 999px;
    font-size: 12px; font-weight: 600;
  }
  .evm-status--ongoing { background: #ecfdf3; color: #15803d; }
  .evm-status--upcoming { background: #eef4ff; color: #1d4ed8; }
  .evm-status--ended { background: #EFE9DF; color: #7B7266; }
  .evm-status-dot { width: 6px; height: 6px; border-radius: 50%; background: #22c55e; animation: evm-pulse 1.4s ease-in-out infinite; }
  @keyframes evm-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
  .evm-status-dday { height: 24px; padding: 0 9px; border-radius: 999px; display: inline-flex; align-items: center; font-size: 12px; font-weight: 600; color: #1F1B16; background: #fff; border: 1px solid #E4DDD0; }

  /* 핵심 정보표: 라벨 | 값 (아이콘은 회색으로 통일) */
  .evm-facts {
    margin: 0 0 28px; padding: 4px 16px;
    background: #fafbfc; border: 1px solid #eef0f3; border-radius: 14px;
  }
  .evm-fact {
    display: grid; grid-template-columns: 76px minmax(0, 1fr); align-items: center; gap: 12px;
    padding: 12px 0; border-bottom: 1px solid #eef0f3;
  }
  .evm-fact:last-child { border-bottom: none; }
  .evm-fact dt { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; color: #7B7266; }
  .evm-fact dt svg { color: #A39A8E; flex-shrink: 0; }
  .evm-fact dd { margin: 0; display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; font-size: 15px; font-weight: 600; color: #1F1B16; min-width: 0; }
  .evm-fact-text { min-width: 0; }
  .evm-fact-sub { font-size: 12px; font-weight: 600; color: #6B7A3D; background: #f4f8ee; padding: 2px 8px; border-radius: 999px; }
  .evm-fact-link {
    margin-left: auto; display: inline-flex; align-items: center; gap: 2px;
    border: none; background: transparent; padding: 0; cursor: pointer; font-family: inherit;
    font-size: 13px; font-weight: 600; color: #7B7266;
  }
  .evm-fact-link:hover { color: #1F1B16; }
  .evm-fact-anchor { color: inherit; text-decoration: none; border-bottom: 1px solid #D3CABB; }
  .evm-fact-anchor:hover { border-bottom-color: #1F1B16; }
  /* 긴 안내 문장용: 굵기를 낮추고 위쪽 정렬 */
  .evm-facts--text { margin-top: 14px; }
  .evm-facts--text .evm-fact { align-items: start; }
  .evm-facts--text .evm-fact dt { padding-top: 1px; }
  .evm-facts--text .evm-fact dd { font-size: 14px; font-weight: 500; color: #4A4239; line-height: 1.6; }

  /* Section: 색 아이콘 박스 대신 제목 앞 초록 세로선 하나로 통일 */
  .evm-section { margin-bottom: 28px; scroll-margin-top: 12px; }
  .evm-section-header {
    display: flex; align-items: center; gap: 8px;
    margin-bottom: 14px; padding-bottom: 10px;
    border-bottom: 1px solid #f1f3f5;
  }
  .evm-section-header.has-action { justify-content: space-between; }
  .evm-section-title-wrap { display: flex; align-items: center; gap: 8px; }
  .evm-section-title {
    display: flex; align-items: center; gap: 8px;
    font-size: 16px; font-weight: 600; color: #1F1B16;
  }
  .evm-section-title::before { content: ""; width: 3px; height: 15px; border-radius: 2px; background: #90C450; }
  .evm-section-icon { display: none; }

  /* Description */
  .evm-desc {
    font-size: 14px; color: #4A4239; line-height: 1.7;
  }

  /* Program guide */
  .evm-guide-grid {
    --evm-guide-row-height: 72px;
    display: grid;
    grid-template-columns: 260px 1fr;
    gap: 12px;
  }
  .evm-guide-panel {
    border: 1px solid #e9ecef;
    border-radius: 12px;
    background: #fff;
    overflow: hidden;
  }
  .evm-guide-panel-head {
    height: 48px;
    padding: 0 14px;
    border-bottom: 1px solid #f1f3f5;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .evm-guide-panel-title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 600;
    color: #1F1B16;
  }
  .evm-guide-pill {
    font-size: 12px;
    font-weight: 600;
    color: #A39A8E;
    white-space: nowrap;
  }
  .evm-guide-day-list,
  .evm-guide-program-scroll {
    max-height: calc(var(--evm-guide-row-height) * 5 + 8px * 4 + 16px);
    overflow-y: auto;
    padding: 8px;
  }
  .evm-guide-day-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .evm-guide-day-item {
    min-height: var(--evm-guide-row-height);
    border: 1px solid #E4DDD0;
    border-radius: 10px;
    padding: 10px;
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    background: #fff;
    transition: color 0.15s, background-color 0.15s, border-color 0.15s, opacity 0.15s, transform 0.15s;
    width: 100%;
    text-align: left;
    font-family: inherit;
  }
  .evm-guide-day-item:hover { border-color: #90b3ff; }
  .evm-guide-day-item.active {
    border-color: #90C450;
    background: #f5f8ff;
    box-shadow: 0 0 0 2px rgba(26,79,214,0.08) inset;
  }
  .evm-guide-date-chip {
    width: 50px;
    height: 50px;
    border-radius: 10px;
    background: #f8f9fc;
    color: #1F1B16;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    font-weight: 600;
  }
  .evm-guide-day-item.active .evm-guide-date-chip {
    background: #90C450;
    color: #1F1B16;
  }
  .evm-guide-date-day { font-size: 12px; font-weight: 600; line-height: 1; opacity: 0.7; }
  .evm-guide-date-week { font-size: 12px; font-weight: 500; margin-top: 2px; }
  .evm-guide-day-info { flex: 1; min-width: 0; }
  .evm-guide-day-title {
    font-size: 14px;
    font-weight: 500;
    color: #1F1B16;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .evm-guide-day-sub { margin-top: 4px; font-size: 12px; color: #A39A8E; }
  .evm-guide-day-count {
    display: none;
  }
  .evm-guide-program-group { margin-bottom: 10px; }
  .evm-guide-program-group:last-child { margin-bottom: 0; }
  .evm-guide-period {
    display: inline-flex;
    padding: 3px 10px;
    border-radius: 999px;
    background: #eff4ff;
    color: #4A7A1E;
    font-size: 11px;
    font-weight: 600;
    margin-bottom: 8px;
  }
  .evm-guide-program-list { display: flex; flex-direction: column; gap: 8px; }
  .evm-guide-program-item {
    min-height: var(--evm-guide-row-height);
    border: 1px solid #E4DDD0;
    border-radius: 10px;
    padding: 12px;
    display: flex;
    align-items: flex-start;
    gap: 10px;
    background: #fff;
  }
  .evm-guide-program-item.clickable {
    cursor: pointer;
    transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
  }
  .evm-guide-program-item.clickable:hover {
    border-color: #b5d98a;
    background: #f7fbf2;
    box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  }
  .evm-guide-program-item.inactive {
    opacity: 0.7;
  }
  .evm-guide-program-item.inactive:hover {
    opacity: 1;
  }
  .evm-guide-program-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    margin-top: 5px;
    flex-shrink: 0;
  }
  .evm-guide-program-dot.done { background: #A39A8E; }
  .evm-guide-program-dot.live { background: #3a4520; }
  .evm-guide-program-dot.upcoming { background: #90C450; }
  .evm-guide-program-body { flex: 1; min-width: 0; }
  .evm-guide-program-name {
    font-size: 13px;
    font-weight: 600;
    color: #1F1B16;
    line-height: 1.35;
  }
  .evm-guide-program-meta {
    margin-top: 5px;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    font-size: 12px;
    color: #A39A8E;
  }
  .evm-guide-program-meta-item { display: inline-flex; align-items: center; gap: 4px; }
  .evm-guide-program-status {
    font-size: 11px;
    font-weight: 600;
    color: #7B7266;
    background: #f8f9fc;
    border-radius: 999px;
    padding: 3px 10px;
    flex-shrink: 0;
  }
  .evm-guide-empty {
    min-height: var(--evm-guide-row-height);
    border: 1px dashed #D3CABB;
    border-radius: 10px;
    color: #A39A8E;
    font-size: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #fafbfc;
  }

  /* Speakers */
  .evm-speakers { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .evm-speaker-card {
    display: flex; gap: 12px; padding: 14px 16px;
    background: #f8f9fc; border-radius: 12px;
    border: 1px solid #f1f3f5;
    transition: border-color 0.15s, box-shadow 0.15s;
  }
  .evm-speaker-card:hover {
    border-color: #dde4f0; box-shadow: 0 2px 12px rgba(0,0,0,0.04);
  }
  .evm-speaker-avatar {
    width: 44px; height: 44px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 14px; font-weight: 600; flex-shrink: 0;
  }
  .evm-speaker-name { font-size: 13px; font-weight: 600; color: #1F1B16; }
  .evm-speaker-role { font-size: 11px; color: #7B7266; margin-top: 1px; }
  .evm-speaker-topic { font-size: 11px; color: #4A7A1E; font-weight: 600; margin-top: 4px; }

  /* Participants bar */
  .evm-participants-bar {
    background: #f8f9fc; border-radius: 12px; padding: 18px 20px;
  }
  .evm-part-header {
    display: flex; justify-content: space-between; align-items: baseline;
    margin-bottom: 10px;
  }
  .evm-part-count {
    font-size: 28px; font-weight: 600; color: #1F1B16;
  }
  .evm-part-count span { font-size: 14px; font-weight: 500; color: #A39A8E; }
  .evm-part-pct {
    font-size: 14px; font-weight: 600; color: #4A7A1E;
  }
  .evm-part-track {
    height: 8px; background: #E4DDD0; border-radius: 100px;
    overflow: hidden; margin-bottom: 10px;
  }
  .evm-part-fill {
    height: 100%; border-radius: 100px;
    background: #90C450;
    transition: width 0.6s cubic-bezier(0.16,1,0.3,1);
  }
  .evm-part-note {
    font-size: 13px; color: #7B7266; font-weight: 500;
    margin-top: 4px;
  }
  .evm-part-note strong { color: #4A7A1E; font-weight: 600; }

  /* Location */
  .evm-map-placeholder {
    height: 180px; border-radius: 12px; overflow: hidden;
    background: #E4DDD0; margin-bottom: 14px;
    position: relative;
  }
  .evm-map-placeholder iframe {
    width: 100%; height: 100%; border: 0;
  }
  .evm-map-placeholder-inner {
    width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: center;
    flex-direction: column; gap: 6px;
    color: #A39A8E; font-size: 13px;
    background: #EFE9DF;
  }
  .evm-address {
    display: flex; align-items: center; gap: 8px;
    font-size: 13px; color: #4A4239; font-weight: 600;
    margin-bottom: 14px;
  }
  .evm-map-links {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }
  .evm-map-link {
    height: 32px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid #dbe1ea;
    background: #fff;
    color: #2F2A23;
    text-decoration: none;
    font-size: 12px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease, transform 0.15s ease;
  }
  .evm-map-link:hover {
    border-color: #90C450;
    color: #4A7A1E;
    background: #f8fbff;
  }
  .evm-map-organizer {
    font-size: 13px;
    color: #4A4239;
    margin-top: 30px;
    margin-bottom: 14px;
  }
  .evm-transport { display: flex; flex-direction: column; gap: 8px; }
  .evm-transport-row {
    display: flex; align-items: flex-start; gap: 10px;
    font-size: 13px; color: #5E554A; line-height: 1.5;
  }
  .evm-transport-icon {
    width: 28px; height: 28px; border-radius: 7px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
  }

  /* Files */
  .evm-files { display: flex; flex-direction: column; gap: 8px; }
  .evm-file-row {
    display: flex; align-items: center; gap: 10px;
    padding: 10px 14px; background: #f8f9fc; border-radius: 9px;
    cursor: pointer; transition: background 0.15s;
  }
  .evm-file-row:hover { background: #eff4ff; }
  .evm-file-name { font-size: 13px; font-weight: 600; color: #1F1B16; flex: 1; }
  .evm-file-size { font-size: 11px; color: #A39A8E; }

  /* Contact */
  .evm-contact-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .evm-contact-item {
    display: flex; align-items: center; gap: 10px;
    padding: 12px 14px; background: #f8f9fc; border-radius: 10px;
  }
  .evm-contact-icon {
    width: 32px; height: 32px; border-radius: 8px;
    background: #eff4ff; display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }
  .evm-contact-label { font-size: 11px; color: #A39A8E; }
  .evm-contact-value { font-size: 13px; color: #1F1B16; font-weight: 600; }

  /* CTA */
  .evm-cta-bar {
    background: #fff; border-top: 1px solid #e9ecef;
    padding: 20px 28px;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    flex-shrink: 0;
  }
  .evm-cta-price-label { font-size: 13px; color: #A39A8E; font-weight: 500; }
  .evm-cta-price { font-size: 26px; font-weight: 600; color: #1F1B16; line-height: 1.2; }
  .evm-cta-actions { display: flex; gap: 10px; }
  .evm-btn-secondary {
    height: 52px; padding: 0 22px; border-radius: 14px;
    border: 1px solid #E4DDD0; background: #fff;
    font-size: 15px; font-weight: 600; color: #4A4239;
    cursor: pointer; font-family: inherit;
    display: flex; align-items: center; gap: 7px;
    transition: color 0.15s, background-color 0.15s, border-color 0.15s, opacity 0.15s, transform 0.15s;
  }
  .evm-btn-secondary:hover { background: #f8f9fc; border-color: #D3CABB; }
  /* 흰 글씨 대비를 위해 브랜드 초록보다 한 단계 진한 톤, 호버도 같은 계열로 */
  .evm-btn-primary {
    height: 52px; padding: 0 30px; border-radius: 14px;
    border: none; background: #90C450; color: #1F1B16;
    font-size: 16px; font-weight: 600; cursor: pointer; font-family: inherit;
    display: flex; align-items: center; gap: 8px;
    transition: background 0.15s, transform 0.15s, box-shadow 0.15s;
    box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  }
  .evm-btn-primary:hover:not(:disabled) { background: #7FB23F; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
  .evm-btn-primary:active:not(:disabled) { transform: translateY(0); }
  .evm-inline-link-btn {
    height: 30px; padding: 0 11px;
    border: 1px solid #dbe1ea; border-radius: 8px;
    background: #fff; color: #2F2A23;
    font-size: 12px; font-weight: 600;
    display: inline-flex; align-items: center; gap: 4px;
    cursor: pointer; font-family: inherit;
    transition: color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease, transform 0.15s ease;
  }
  .evm-inline-link-btn:hover {
    border-color: #90C450; color: #4A7A1E; background: #f8fbff;
  }

  /* Responsive */
  /* 데스크톱: 팝업 높이를 포스터(3:4) 크기에 맞춘다. 포스터 450x600, 오른쪽 내용은 내부 스크롤. */
  @media (min-width: 1024px) {
    .evm-modal { height: min(600px, calc(100vh - 64px)); }
    .evm-poster-panel { width: auto; height: 100%; aspect-ratio: 3 / 4; }
    .evm-right-panel { max-height: 100%; min-height: 0; }
  }
  @media (max-width: 1023px) {
    .evm-overlay { padding: 18px 12px; }
    .evm-modal {
      flex-direction: column;
      max-width: 780px;
      max-height: calc(100vh - 24px);
      width: min(100%, calc(100vw - 24px));
    }
    .evm-poster-panel { width: 100%; height: 264px; }
    .evm-right-panel { max-height: none; }
    .evm-right-header { padding: 16px 20px 0; }
    .evm-quick-info { grid-template-columns: repeat(2, 1fr); }
    .evm-speakers { grid-template-columns: 1fr; }
    .evm-contact-grid { grid-template-columns: 1fr; }
    .evm-right-title { font-size: 21px; }
    .evm-right-sub { font-size: 14px; margin-bottom: 12px; }
    .evm-content { padding: 16px 20px 22px; }
    .evm-cta-bar { padding: 14px 20px; }
    .evm-guide-grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 767px) {
    /* 오버레이: 하단 시트처럼 배치 */
    .evm-overlay {
      padding: 0;
      align-items: flex-end;
    }
    /* 모달: 하단에서 올라오는 시트 형태, 높이 고정 */
    .evm-modal {
      width: 100%;
      max-width: 100%;
      height: calc(100vh - 56px);
      max-height: calc(100vh - 56px);
      border-radius: 20px 20px 0 0;
      margin: 0;
      transform: translateY(100%);
    }
    .evm-overlay.open .evm-modal {
      transform: translateY(0);
    }
    /* 포스터: 높이 줄여서 컨텐츠 공간 확보 */
    .evm-poster-panel { height: 200px; }
    /* 우측 패널: 나머지 높이 채우고 내부 스크롤 가능하게 */
    .evm-right-panel {
      flex: 1;
      min-height: 0;
      max-height: calc(100vh - 56px - 200px);
      overflow: hidden;
    }
    /* 버튼을 별도 행으로 — absolute 해제 */
    .evm-topbar-right {
      position: static;
      display: flex;
      justify-content: flex-end;
      padding: 14px 14px 0;
      gap: 8px;
    }
    .evm-right-header { padding: 6px 18px 0; }
    .evm-right-title { font-size: 18px; line-height: 1.3; }
    .evm-right-sub { font-size: 13px; margin-bottom: 14px; }
    .evm-content { padding: 4px 18px 24px; }
    /* 퀵인포: 2컬럼 (일시+시간 / 장소) */
    .evm-quick-info { grid-template-columns: repeat(2, 1fr); gap: 8px; margin-bottom: 16px; }
    .evm-qi-item { padding: 12px 12px; }
    .evm-qi-icon { width: 30px; height: 30px; border-radius: 7px; }
    .evm-qi-label { font-size: 11px; }
    .evm-qi-value { font-size: 13px; word-break: keep-all; white-space: normal; line-height: 1.4; }
    .evm-section { margin-bottom: 28px; }
    .evm-section-header { margin-bottom: 12px; padding-bottom: 10px; }
    .evm-section-title { font-size: 14px; }
    .evm-desc { font-size: 13px; line-height: 1.65; }
    .evm-guide-panel-head {
      height: auto;
      padding: 10px 12px;
      align-items: flex-start;
      gap: 8px;
      flex-wrap: wrap;
    }
    .evm-guide-day-item,
    .evm-guide-program-item {
      min-height: unset;
      padding: 10px;
    }
    .evm-part-header,
    .evm-part-note {
      flex-direction: column;
      align-items: flex-start;
    }
    .evm-file-row {
      align-items: flex-start;
      flex-wrap: wrap;
    }
    /* CTA 바: 세로 배치 */
    .evm-cta-bar {
      padding: 12px 16px;
      flex-direction: column;
      align-items: stretch;
    }
    .evm-cta-price-label { font-size: 12px; }
    .evm-cta-price { font-size: 22px; }
    .evm-cta-actions {
      width: 100%;
      flex-direction: column;
    }
    .evm-btn-primary,
    .evm-btn-secondary {
      width: 100%;
      justify-content: center;
      height: 46px;
      font-size: 14px;
    }
  }
`;


function formatTime(startAt, endAt) {
  const pick = (v) => {
    if (!v) return "";
    const m = String(v).match(/(\d{2}):(\d{2})/);
    return m ? `${m[1]}:${m[2]}` : "";
  };
  const a = pick(startAt);
  const b = pick(endAt);
  if (a && b) return `${a} ~ ${b}`;
  if (a || b) return a || b;
  return "시간 미정";
}

const KO_WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
// "2026.03.01 (일)" 형식
function formatDateWithWeekday(value) {
  const m = value ? String(value).match(/^(\d{4})-(\d{2})-(\d{2})/) : null;
  if (!m) return null;
  const day = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return `${m[1]}.${m[2]}.${m[3]} (${KO_WEEKDAYS[day.getDay()]})`;
}
function toLocalDay(value) {
  const m = value ? String(value).match(/^(\d{4})-(\d{2})-(\d{2})/) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
// 행사 상태 칩: 진행 중 / 예정(D-N) / 종료
function getStatusBadge(status, startAt, endAt) {
  const s = String(status || "").toUpperCase();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = toLocalDay(startAt);
  const end = toLocalDay(endAt) || start;
  if (["ENDED", "CLOSED", "CANCELLED"].includes(s) || (end && end < today)) return { tone: "ended", label: "종료" };
  if (start && start > today) {
    const d = Math.round((start - today) / 86400000);
    return { tone: "upcoming", label: "예정", dday: `D-${d}` };
  }
  return { tone: "ongoing", label: "진행 중" };
}
function normalizeFee(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function toDateKey(value) {
  if (!value) return null;
  const s = String(value);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return `${m[1]}-${m[2]}-${m[3]}`;
}

function toLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateTime(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toDateFromKey(key) {
  if (!key) return null;
  const d = new Date(`${key}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDateKeyLabel(key) {
  if (!key) return "일정 미정";
  return key.replaceAll("-", ".");
}

function weekdayShortKey(key) {
  const d = toDateFromKey(key);
  if (!d) return "-";
  return ["일", "월", "화", "수", "목", "금", "토"][d.getDay()];
}

function buildDateKeys(startAt, endAt, scheduleList) {
  const startKey = toDateKey(startAt);
  const endKey = toDateKey(endAt);
  const bySchedule = (Array.isArray(scheduleList) ? scheduleList : [])
    .map((item) => toDateKey(item?.dateKey ?? item?.startAt ?? item?.date ?? item?.day))
    .filter(Boolean);

  if (bySchedule.length > 0) return [...new Set(bySchedule)].sort();

  if (startKey && endKey) {
    const result = [];
    let cursor = toDateFromKey(startKey);
    const end = toDateFromKey(endKey);
    if (cursor && end) {
      while (cursor.getTime() <= end.getTime()) {
        const y = cursor.getFullYear();
        const m = String(cursor.getMonth() + 1).padStart(2, "0");
        const d = String(cursor.getDate()).padStart(2, "0");
        result.push(`${y}-${m}-${d}`);
        cursor.setDate(cursor.getDate() + 1);
      }
      if (result.length > 0) return result;
    }
  }

  if (startKey) return [startKey];
  return [];
}

function normalizeScheduleItem(item, idx, fallbackDateKey, boothNameMap = new Map()) {
  const startAt = item?.startAt ?? item?.startDateTime ?? null;
  const endAt = item?.endAt ?? item?.endDateTime ?? null;
  const rawProgramId = item?.programId ?? item?.id ?? item?.program_id;
  const programId = Number(rawProgramId);
  const boothId = Number(item?.boothId);
  const timeText =
    item?.time ??
    (startAt || endAt ? formatTime(startAt, endAt) : "시간 미정");
  const dateKey = toDateKey(startAt ?? item?.date ?? item?.day) ?? fallbackDateKey;
  const title =
    item?.programTitle ?? item?.programName ?? item?.title ?? item?.name ?? `프로그램 ${idx + 1}`;
  const place =
    item?.location ??
    item?.place ??
    item?.zone ??
    item?.boothName ??
    boothNameMap.get(boothId) ??
    (item?.boothId ? `부스 ${item.boothId}` : "장소 미정");
  const category = String(item?.category ?? "").toUpperCase();
  const rawStatus = String(item?.status ?? "").toUpperCase();
  let status =
    rawStatus.includes("DONE") || rawStatus.includes("END")
      ? "done"
      : rawStatus.includes("LIVE") || rawStatus.includes("ONGOING")
        ? "live"
        : "upcoming";
  const todayKey = toLocalDateKey();
  if (status === "upcoming" && dateKey && dateKey < todayKey) {
    status = "done";
  }
  if (dateKey === todayKey) {
    const now = new Date();
    const start = parseDateTime(startAt);
    const end = parseDateTime(endAt);
    if (start && end) {
      if (now > end) status = "done";
      else if (now >= start) status = "live";
      else status = "upcoming";
    } else if (start) {
      status = now >= start ? "live" : "upcoming";
    } else if (end) {
      status = now > end ? "done" : "upcoming";
    }
  }

  const minuteMatch = String(timeText).match(/(\d{1,2}):(\d{2})/);
  const minutes = minuteMatch
    ? Number(minuteMatch[1]) * 60 + Number(minuteMatch[2])
    : null;
  const period =
    minutes === null ? "오후" : minutes < 12 * 60 ? "오전" : minutes < 18 * 60 ? "오후" : "저녁";

  return {
    id: Number.isFinite(programId) ? programId : `${title}-${idx}`,
    programId: Number.isFinite(programId) ? programId : null,
    dateKey,
    category,
    title,
    timeText,
    place,
    status,
    period,
  };
}

const SPEAKER_CARD_ACCENTS = [
  { bg: "#eff4ff", color: "#4A7A1E" },
  { bg: "#f5f3ff", color: "#7c3aed" },
  { bg: "#ecfdf5", color: "#059669" },
  { bg: "#fff7ed", color: "#d97706" },
];

function toSpeakerCard(program, speaker, index) {
  const accent = SPEAKER_CARD_ACCENTS[index % SPEAKER_CARD_ACCENTS.length];
  const speakerName = String(speaker?.speakerName || "연사").trim();
  const speakerBio = String(speaker?.speakerBio || "").trim();
  return {
    name: speakerName,
    role: speakerBio || "세션 진행 연사",
    topic: program?.title || "",
    avatar: speakerName.slice(0, 1) || "?",
    bg: accent.bg,
    color: accent.color,
  };
}


/* ── 샘플 강아지 이미지 (외부 무료 이미지) ── */
const DOG_SAMPLES = [
  "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&h=900&fit=crop",
  "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=600&h=900&fit=crop",
  "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=600&h=900&fit=crop",
  "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=600&h=900&fit=crop",
  "https://images.unsplash.com/photo-1552053831-71594a27632d?w=600&h=900&fit=crop",
  "https://images.unsplash.com/photo-1517849845537-4d257902454a?w=600&h=900&fit=crop",
  "https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=600&h=900&fit=crop",
  "https://images.unsplash.com/photo-1518717758536-85ae29035b6d?w=600&h=900&fit=crop",
];
function getDogImage(eventId) {
  const idx = typeof eventId === "number" ? eventId : 0;
  return DOG_SAMPLES[Math.abs(idx) % DOG_SAMPLES.length];
}

function formatDistanceLabel(distanceValue) {
  const distance = Number(distanceValue || 0);
  if (!Number.isFinite(distance) || distance <= 0) return "거리 정보 없음";
  if (distance >= 1000) {
    return `${(distance / 1000).toFixed(distance >= 10000 ? 0 : 1)}km`;
  }
  return `${Math.round(distance)}m`;
}

function joinGuideParts(parts) {
  return parts.filter(Boolean).join(" · ");
}

const KAKAO_LOCAL_API_BASE_URL = "https://dapi.kakao.com/v2/local";

function buildKakaoLocalParams(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    searchParams.set(key, String(value));
  });
  return searchParams.toString();
}

async function fetchKakaoLocal(path, params, restKey) {
  const query = buildKakaoLocalParams(params);
  const endpoint = `${KAKAO_LOCAL_API_BASE_URL}${path}${query ? `?${query}` : ""}`;
  const response = await fetch(endpoint, {
    headers: {
      Authorization: `KakaoAK ${restKey}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Kakao Local API failed: ${response.status}`);
  }

  const payload = await response.json();
  return Array.isArray(payload?.documents) ? payload.documents : [];
}

async function resolveLocationOrigin(locationText, restKey) {
  const keywordResults = await fetchKakaoLocal(
    "/search/keyword.json",
    { query: locationText, size: 1 },
    restKey,
  );
  const keywordMatch = keywordResults[0];
  if (keywordMatch) {
    return {
      x: Number(keywordMatch.x),
      y: Number(keywordMatch.y),
    };
  }

  const addressResults = await fetchKakaoLocal(
    "/search/address.json",
    { query: locationText, size: 1 },
    restKey,
  );
  const addressMatch = addressResults[0];
  if (!addressMatch) {
    throw new Error("Location origin not found");
  }

  return {
    x: Number(addressMatch.x),
    y: Number(addressMatch.y),
  };
}

function pickNearestPlace(list) {
  return Array.isArray(list) && list.length > 0 ? list[0] : null;
}

function buildNearbyGuide(place, extraInfo = "") {
  if (!place) return "정보 없음";

  return joinGuideParts([
    `${place.place_name} 도보 ${formatDistanceLabel(place.distance)}`,
    place.road_address_name || place.address_name || "",
    extraInfo,
  ]);
}

async function fetchActualTransportGuide(locationText, restKey) {
  const origin = await resolveLocationOrigin(locationText, restKey);
  const nearbyOptions = {
    x: origin.x,
    y: origin.y,
    radius: 2000,
    sort: "distance",
    size: 5,
  };

  const [subwayResults, busResults, parkingResults] = await Promise.all([
    fetchKakaoLocal(
      "/search/category.json",
      { category_group_code: "SW8", ...nearbyOptions },
      restKey,
    ),
    fetchKakaoLocal(
      "/search/keyword.json",
      { query: "버스정류장", ...nearbyOptions, radius: 1500 },
      restKey,
    ),
    fetchKakaoLocal(
      "/search/category.json",
      { category_group_code: "PK6", ...nearbyOptions },
      restKey,
    ),
  ]);

  return {
    subway: buildNearbyGuide(pickNearestPlace(subwayResults)),
    bus: buildNearbyGuide(pickNearestPlace(busResults)),
    car: buildNearbyGuide(pickNearestPlace(parkingResults)),
  };
}

export default function EventDetailModal({ event, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [detailLoading, setDetailLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const mapSectionRef = useRef(null);
  const [programList, setProgramList] = useState([]);
  const [boothNameMap, setBoothNameMap] = useState(new Map());
  const [speakerCards, setSpeakerCards] = useState([]);
  const [regStatus, setRegStatus] = useState("");
  const [applyId, setApplyId] = useState(null);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState("");
  const [regLoaded, setRegLoaded] = useState(true);
  const [selectedDateKey, setSelectedDateKey] = useState("");
  const [transportInfo, setTransportInfo] = useState({
    loading: true,
    subway: "",
    bus: "",
    car: "",
  });
  const overlayRef = useRef(null);
  const dayListRef = useRef(null);
  const dayItemRefs = useRef({});
  const scrollDayList = (dir) => {
    if (dayListRef.current) dayListRef.current.scrollLeft += dir * 160;
  };

  const modalEventId = Number(event?.eventId ?? event?.id);
  const hasToken = !!tokenStore.getAccess();
  const RegistrationStatus = Object.freeze({
    APPLIED: "APPLIED",
    CANCELLED: "CANCELLED",
    APPROVED: "APPROVED",
    REJECTED: "REJECTED",
  });

  useEffect(() => {
    requestAnimationFrame(() => setIsOpen(true));
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!Number.isFinite(modalEventId)) {
      setRegLoaded(true);
      setDetail(null);
      setError("이벤트 정보를 불러올 수 없습니다.");
      setDetailLoading(false);
      return () => {
        mounted = false;
      };
    }

    const fetchDetailAndRegistration = async () => {
      setDetailLoading(true);
      setError("");
      setRegError("");
      setProgramList([]);
      setBoothNameMap(new Map());
      setSpeakerCards([]);
      try {
        const res = await eventApi.getEventDetail(modalEventId);
        const data = res.data.data;
        if (mounted) setDetail(data);
        const [programResult, boothResult] = await Promise.allSettled([
          programApi.getAllProgramsByEvent({
            eventId: modalEventId,
            sort: "startAt,asc",
          }),
          boothApi.getEventBooths({
            eventId: modalEventId,
            size: 300,
            sort: "boothId,asc",
          }),
        ]);

        if (programResult.status === "fulfilled") {
          const programRes = programResult.value;
          if (mounted && Array.isArray(programRes)) {
            const filtered = programRes.filter(
              (item) => Number(item?.eventId) === modalEventId,
            );
            setProgramList(filtered.length > 0 ? filtered : programRes);
          }
        } else {
          console.error(programResult.reason);
          if (mounted) setProgramList([]);
        }

        if (boothResult.status === "fulfilled") {
          const boothRows = Array.isArray(boothResult.value?.data?.data?.content)
            ? boothResult.value.data.data.content
            : [];
          const nextBoothMap = new Map(
            boothRows
              .map((item) => [Number(item?.boothId), item?.placeName])
              .filter(([boothId, placeName]) => Number.isFinite(boothId) && placeName),
          );
          if (mounted) setBoothNameMap(nextBoothMap);
        } else {
          console.error(boothResult.reason);
          if (mounted) setBoothNameMap(new Map());
        }

        if (hasToken) {
          try {
            await fetchMyRegistrations();
          } catch (e) {
            if (e?.response?.status === 401) {
              if (mounted) setRegError("로그인이 필요합니다.");
            }
          }
        }
      } catch (e) {
        const msg =
          e?.response?.data?.message || e?.message || "Failed to load detail.";
        if (mounted) setError(msg);
      } finally {
        if (mounted) setDetailLoading(false);
      }
    };

    fetchDetailAndRegistration();
    return () => {
      mounted = false;
    };
  }, [modalEventId]);

  useEffect(() => {
    let cancelled = false;
    const locationText = String(detail?.location || event?.location || "").trim();

    if (!locationText || locationText === "장소 미정") {
      setTransportInfo({
        loading: false,
        subway: "주변 지하철역 정보를 확인할 수 없습니다.",
        bus: "주변 버스정류장 정보를 확인할 수 없습니다.",
        car: "주변 주차장 정보를 확인할 수 없습니다.",
      });
      return () => {
        cancelled = true;
      };
    }

    const restKey = import.meta.env.VITE_KAKAO_REST_KEY;
    if (!restKey) {
      setTransportInfo({
        loading: false,
        subway: "정보 없음",
        bus: "정보 없음",
        car: "정보 없음",
      });
      return () => {
        cancelled = true;
      };
    }

    setTransportInfo((prev) => ({ ...prev, loading: true }));

    fetchActualTransportGuide(locationText, restKey)
      .then((next) => {
        if (!cancelled) {
          setTransportInfo({
            loading: false,
            subway: next.subway,
            bus: next.bus,
            car: next.car,
          });
        }
      })
      .catch((transportError) => {
        console.error("[EventDetailModal] transport lookup failed:", transportError);
        if (!cancelled) {
          setTransportInfo({
            loading: false,
            subway: "정보 없음",
            bus: "정보 없음",
            car: "정보 없음",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [detail?.location, event?.location]);

  const handleClose = () => {
    setIsOpen(false);
    setTimeout(onClose, 280);
  };

  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) handleClose();
  };

  const redirectToLogin = () => {
    navigate("/auth/login", {
      state: {
        from: `${location?.pathname || "/"}${location?.search || ""}`,
      },
    });
  };

  const fetchMyRegistrations = async () => {
    if (!hasToken || !Number.isFinite(modalEventId)) {
      setRegLoaded(true);
      return;
    }
    setRegLoading(true);
    setRegLoaded(false);
    try {
      const regRes = await axiosInstance.get(
        "/api/users/me/event-registrations",
        { params: { page: 0, size: 50 } },
      );
      const regContent = regRes.data.data.content;
      const regList = Array.isArray(regContent) ? regContent : [];
      const matched = regList.find(
        (r) => Number(r?.eventId) === modalEventId,
      );
      if (matched) {
        setApplyId(matched?.applyId ?? null);
        setRegStatus(matched?.status ?? "");
      } else {
        setApplyId(null);
        setRegStatus("");
      }
      console.log(
        "[reg] modalEventId",
        modalEventId,
        "len",
        regList.length,
        "matched",
        matched ?? null,
      );
    } finally {
      setRegLoading(false);
      setRegLoaded(true);
    }
  };

  const desc = detail?.description || "설명 없음";
  const loc = detail?.location || event?.location || "장소 미정";
  const organizerName = detail?.organizer || event?.organizer || "정보 없음";
  const organizerPhone =
    detail?.organizerPhone || event?.organizerPhone || detail?.contact?.phone || "정보 없음";
  const organizerEmail =
    detail?.organizerEmail || event?.organizerEmail || detail?.contact?.email || "정보 없음";
  const transportLoadingText = "주변 정보를 불러오는 중...";
  const transportFallbackText = "주변 정보를 확인할 수 없습니다.";
  const subwayGuide = transportInfo.loading ? transportLoadingText : transportInfo.subway || transportFallbackText;
  const busGuide = transportInfo.loading ? transportLoadingText : transportInfo.bus || transportFallbackText;
  const carGuide = transportInfo.loading ? transportLoadingText : transportInfo.car || transportFallbackText;
  const hasValidLocation = Boolean(loc && loc !== "장소 미정");
  const encodedLocation = hasValidLocation ? encodeURIComponent(loc) : "";
  const mapEmbedUrl = hasValidLocation
    ? `https://maps.google.com/maps?q=${encodedLocation}&z=15&output=embed`
    : "";
  const kakaoMapUrl = hasValidLocation
    ? `https://map.kakao.com/?q=${encodedLocation}`
    : "";
  const naverMapUrl = hasValidLocation
    ? `https://map.naver.com/v5/search/${encodedLocation}`
    : "";
  const rawFee = detail?.baseFee ?? event?.baseFee;
  const fee = normalizeFee(rawFee);
  const displayTitle = normalizeEventTitle(detail?.eventName || event?.title, detail || event || {});
  const timeLabel =
    detail?.startAt || detail?.endAt
      ? formatTime(detail?.startAt, detail?.endAt)
      : "시간 미정";
  const statusLabel = detail?.status || "-";
  // 정보표용: 기간 전체와 일수, 상태 칩
  const rangeStart = formatDateWithWeekday(detail?.startAt);
  const rangeEnd = formatDateWithWeekday(detail?.endAt);
  const periodLabel = rangeStart
    ? rangeEnd && rangeEnd !== rangeStart ? `${rangeStart} – ${rangeEnd}` : rangeStart
    : "일정 미정";
  const periodDays = (() => {
    const a = toLocalDay(detail?.startAt);
    const b = toLocalDay(detail?.endAt);
    if (!a || !b) return null;
    const n = Math.round((b - a) / 86400000) + 1;
    return n > 1 ? `${n}일간` : null;
  })();
  const statusBadge = detail ? getStatusBadge(detail?.status, detail?.startAt, detail?.endAt) : null;
  const roundLabel =
    detail?.roundNo !== undefined && detail?.roundNo !== null
      ? String(detail.roundNo)
      : "-";

  const todayParticipantCount = Number(
    detail?.todayCheckinCount ??
      event?.todayCheckinCount ??
      event?.participants ??
      0,
  );
  const totalParticipantCount = Number(
    detail?.totalParticipantCount ??
      event?.totalParticipantCount ??
      detail?.todayCheckinCount ??
      event?.todayCheckinCount ??
      event?.participants ??
      0,
  );
  const preregistrationCount = Number(
    detail?.preRegistrationCount ??
      detail?.appliedCount ??
      event?.preRegistrationCount ??
      event?.appliedCount ??
      event?.participants ??
      0,
  );
  const eventStart = parseDateTime(detail?.startAt ?? event?.startAt);
  const eventEnd = parseDateTime(detail?.endAt ?? event?.endAt);
  const eventDayCount =
    eventStart && eventEnd
      ? Math.max(
          1,
          Math.floor(
            (new Date(
              eventEnd.getFullYear(),
              eventEnd.getMonth(),
              eventEnd.getDate(),
            ).getTime() -
              new Date(
                eventStart.getFullYear(),
                eventStart.getMonth(),
                eventStart.getDate(),
              ).getTime()) /
              (24 * 60 * 60 * 1000),
          ) + 1,
        )
      : 1;
  const dailyBaseline =
    preregistrationCount > 0 ? preregistrationCount / eventDayCount : 0;
  const dailyBaselineDisplay = Math.max(0, Math.round(dailyBaseline));
  const dailyProgressPct =
    dailyBaseline > 0
      ? Math.round((todayParticipantCount / dailyBaseline) * 100)
      : 0;
  const dailyProgressBarPct = Math.max(0, Math.min(100, dailyProgressPct));
  const cumulativePct =
    preregistrationCount > 0
      ? Math.round((totalParticipantCount / preregistrationCount) * 100)
      : 0;
  const canCancel =
    regStatus === RegistrationStatus.APPLIED ||
    regStatus === RegistrationStatus.APPROVED;
  const canApply = !regStatus || regStatus === RegistrationStatus.CANCELLED;

  const fallbackDateKey = toDateKey(detail?.startAt);
  const normalizedPrograms = (
    programList.length > 0 ? programList : detail?.schedule || []
  ).map((item, idx) =>
    normalizeScheduleItem(item, idx, fallbackDateKey, boothNameMap),
  );

  const dateKeys = buildDateKeys(detail?.startAt, detail?.endAt, normalizedPrograms);
  const dayList = dateKeys.map((key, idx) => {
    const count = normalizedPrograms.filter((p) => p.dateKey === key).length;
    return {
      key,
      index: idx + 1,
      label: formatDateKeyLabel(key),
      weekday: weekdayShortKey(key),
      count,
    };
  });
  const todayKey = toLocalDateKey();
  const isOngoingEvent =
    String(detail?.status ?? event?.status ?? "").toUpperCase() === "ONGOING";

  const effectiveDateKey =
    (selectedDateKey && dayList.some((d) => d.key === selectedDateKey)
      ? selectedDateKey
      : (isOngoingEvent && dayList.some((d) => d.key === todayKey && d.count > 0)
          ? todayKey
          : dayList.find((d) => d.count > 0)?.key || dayList[0]?.key)) || "";

  useEffect(() => {
    if (!effectiveDateKey) return;
    const target = dayItemRefs.current[effectiveDateKey];
    if (!target) return;
    // scrollIntoView는 팝업 본문까지 같이 스크롤하므로, 일자 목록 자체만 스크롤한다.
    let list = target.parentElement;
    while (list && list !== document.body) {
      const oy = getComputedStyle(list).overflowY;
      if ((oy === "auto" || oy === "scroll") && list.scrollHeight > list.clientHeight) break;
      list = list.parentElement;
    }
    if (!list || list === document.body || list.classList.contains("evm-body-scroll")) return;
    const listRect = list.getBoundingClientRect();
    const itemRect = target.getBoundingClientRect();
    if (itemRect.top < listRect.top) list.scrollTop -= listRect.top - itemRect.top;
    else if (itemRect.bottom > listRect.bottom) list.scrollTop += itemRect.bottom - listRect.bottom;
  }, [effectiveDateKey, dayList.length]);

  const selectedPrograms = normalizedPrograms.filter(
    (item) => item.dateKey === effectiveDateKey,
  );
  const speakerProgramKey = selectedPrograms
    .filter((item) => Number.isFinite(item?.programId))
    .map((item) => `${item.programId}:${item.category}`)
    .join("|");

  useEffect(() => {
    let cancelled = false;

    const candidatePrograms = selectedPrograms
      .filter((item) => Number.isFinite(item?.programId))
      .sort((left, right) => {
        if (left.category === "SESSION" && right.category !== "SESSION") return -1;
        if (left.category !== "SESSION" && right.category === "SESSION") return 1;
        return 0;
      })
      .slice(0, 6);

    if (candidatePrograms.length === 0) {
      setSpeakerCards([]);
      return () => {
        cancelled = true;
      };
    }

    const fetchSpeakerCards = async () => {
      const speakerResults = await Promise.all(
        candidatePrograms.map(async (program) => {
          try {
            const response = await programApi.getProgramSpeakers(program.programId);
            const speakers = Array.isArray(response?.data?.data)
              ? response.data.data
              : [];
            return { program, speakers };
          } catch (speakerError) {
            console.error(speakerError);
            return { program, speakers: [] };
          }
        }),
      );

      const nextCards = [];
      const seen = new Set();

      speakerResults.forEach(({ program, speakers }) => {
        speakers.forEach((speaker) => {
          const speakerKey =
            speaker?.speakerId ?? `${speaker?.speakerName || "speaker"}-${program.programId}`;
          if (seen.has(speakerKey)) return;
          seen.add(speakerKey);
          nextCards.push(toSpeakerCard(program, speaker, nextCards.length));
        });
      });

      if (!cancelled) {
        setSpeakerCards(nextCards.slice(0, 4));
      }
    };

    fetchSpeakerCards();
    return () => {
      cancelled = true;
    };
  }, [speakerProgramKey, selectedPrograms]);

  const periods = ["오전", "오후", "저녁"];
  const programGroups = periods.map((period) => ({
    period,
    items: selectedPrograms.filter((item) => item.period === period),
  }));
  const totalProgramCount = normalizedPrograms.length;
  const visibleSpeakerCards =
    speakerCards.length > 0
      ? speakerCards
      : Array.isArray(detail?.speakers)
        ? detail.speakers
        : [];

  const handleViewProgramDetail = (programId, category) => {
    if (!Number.isFinite(Number(programId))) return;
    // 상세에서 "뒤로"를 누르면 이 팝업을 연 페이지로 돌아오도록 출발 화면과 이름을 넘긴다
    const PAGE_LABELS = {
      "/event/current": "현재 진행 행사",
      "/event/upcoming": "예정 행사",
      "/event/closed": "종료 행사",
      "/event/eventschedule": "행사 일정 안내",
    };
    // 콘테스트는 투표·참가견이 있는 콘테스트 상세로 (목록 카드와 같은 규칙)
    const isContest = String(category ?? "").toUpperCase().includes("CONTEST");
    const target = isContest && Number.isFinite(modalEventId)
      ? `/program/contest/${modalEventId}/detail/${Number(programId)}`
      : `/program/detail?programId=${Number(programId)}`;
    navigate(target, {
      state: {
        from: location.pathname + location.search,
        fromLabel: PAGE_LABELS[location.pathname] || "이전 페이지",
      },
    });
  };

  const copyTextFallback = (text) => {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    textarea.remove();
    return copied;
  };

  const handleShare = async () => {
    const currentUrl = window.location.href;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(currentUrl);
      } else {
        copyTextFallback(currentUrl);
      }
    } catch {
      copyTextFallback(currentUrl);
    }
    window.alert("현재 url이 복사되었습니다");
  };

  const handleApply = async () => {
    if (!Number.isFinite(modalEventId) || regLoading) return;
    if (!hasToken) {
      setRegError("로그인이 필요합니다.");
      redirectToLogin();
      return;
    }
    setRegLoading(true);
    setRegError("");
    try {
      const res = await axiosInstance.post("/api/event-registrations", {
        eventId: modalEventId,
      });
      const data = res.data.data;
      const newApplyId =
        data?.applyId ?? data?.eventRegistrationId ?? data?.id ?? null;
      setApplyId(newApplyId);
      setRegStatus(data?.status ?? RegistrationStatus.APPLIED);
      if (hasToken) {
        await fetchMyRegistrations();
      }
      if (fee > 0) {
        const params = new URLSearchParams({
          eventId: String(modalEventId),
          amount: String(fee),
          title: displayTitle || "",
          returnUrl: location?.pathname || "/",
        });
        navigate(`/payment/checkout?${params.toString()}`);
      }
    } catch (e) {
      if (e?.response?.status === 409) {
        setRegError("이미 신청이 완료되었습니다.");
        setRegStatus(RegistrationStatus.APPLIED);
        if (hasToken) {
          try {
            await fetchMyRegistrations();
          } catch (err) {
            if (err?.response?.status === 401) {
              setRegError("로그인이 필요합니다.");
              redirectToLogin();
            }
          }
        }
        if (fee > 0) {
          const params = new URLSearchParams({
            eventId: String(modalEventId),
            amount: String(fee),
              title: displayTitle || "",
            returnUrl: location?.pathname || "/",
          });
          navigate(`/payment/checkout?${params.toString()}`);
        }
      } else if (e?.response?.status === 401) {
        setRegError("로그인이 필요합니다.");
        redirectToLogin();
      } else {
        console.error(e);
        setRegError("참가 신청에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      setRegLoading(false);
    }
  };

  const handleCancel = async () => {
    if (regLoading) return;
    if (!applyId) {
      setRegError("신청 정보를 찾을 수 없습니다.");
      return;
    }
    if (!hasToken) {
      setRegError("로그인이 필요합니다.");
      redirectToLogin();
      return;
    }
    const confirmed = window.confirm("확인을 누르시면 결제가 취소됩니다.");
    if (!confirmed) return;

    setRegLoading(true);
    setRegError("");
    try {
      await axiosInstance.delete(`/api/event-registrations/${applyId}`);
      setRegStatus(RegistrationStatus.CANCELLED);
      if (hasToken) {
        await fetchMyRegistrations();
      }
    } catch (e) {
      if (e?.response?.status === 401) {
        setRegError("로그인이 필요합니다.");
        redirectToLogin();
      } else {
        console.error(e);
        const msg =
          e?.response?.data?.error?.message ||
          e?.response?.data?.message ||
          "취소에 실패했습니다. 잠시 후 다시 시도해 주세요.";
        setRegError(msg);
      }
    } finally {
      setRegLoading(false);
    }
  };

  const posterSrc = resolveImageUrl(
    event.image || getEventImage(modalEventId) || detail?.imageUrl,
    getDogImage(modalEventId),
  );

  return (
    <>
      <style>{modalStyles}</style>
      <div
        ref={overlayRef}
        className={`evm-overlay ${isOpen ? "open" : ""}`}
        onClick={handleOverlayClick}
      >
        <div className="evm-modal">
          {/* Left — poster */}
          <div className="evm-poster-panel">
            <img
              className="evm-poster-bg"
              src={posterSrc}
              alt=""
              aria-hidden="true"
              onError={(e) => { e.target.onerror = null; e.target.src = getDogImage(modalEventId ?? 0); }}
            />
            <img
              className="evm-poster-img"
              src={posterSrc}
              alt={event.title}
              onError={(e) => { e.target.onerror = null; e.target.src = getDogImage(modalEventId ?? 0); }}
            />
            <div className="evm-poster-overlay">
              {/* 포스터 뱃지도 정보 영역과 같은 상태 판정(getStatusBadge)을 쓴다 (PLANNED 등도 올바르게 표시) */}
              {statusBadge?.tone === "upcoming" ? (
                <div className="evm-poster-badge" style={{ background: "rgba(26,79,214,0.9)" }}>
                  UPCOMING
                </div>
              ) : statusBadge?.tone === "ended" ? (
                <div className="evm-poster-badge" style={{ background: "rgba(107,114,128,0.9)" }}>
                  종료
                </div>
              ) : statusBadge?.tone === "ongoing" ? (
                <div className="evm-poster-badge">
                  <div className="ev-live-dot" />
                  LIVE
                </div>
              ) : null}
              <div className="evm-poster-category">{event.category}</div>
            </div>
          </div>

          {/* Right — content */}
          <div className="evm-right-panel" style={{ position: "relative" }}>
            <div className="evm-topbar-right">
              <button className="evm-icon-btn" title="공유" onClick={handleShare}>
                <Share2 size={15} />
              </button>
              <button className="evm-icon-btn" title="북마크">
                <Bookmark size={15} />
              </button>
              <button
                className="evm-icon-btn"
                onClick={handleClose}
                title="닫기"
              >
                <X size={17} />
              </button>
            </div>

            <div className="evm-right-header">
              {statusBadge && (
                <div className="evm-status-row">
                  <span className={`evm-status evm-status--${statusBadge.tone}`}>
                    {statusBadge.tone === "ongoing" && <span className="evm-status-dot" />}
                    {statusBadge.label}
                  </span>
                  {statusBadge.dday && <span className="evm-status-dday">{statusBadge.dday}</span>}
                </div>
              )}
              <h2 className="evm-right-title">{displayTitle}</h2>
              {organizerName !== "정보 없음" && (
                <div className="evm-right-sub">주최 · {organizerName}</div>
              )}
            </div>

          <div className="evm-body-scroll">
          {/* Body */}
          <div className="evm-content">
            {detailLoading && (
              <div className="evm-desc">Loading...</div>
            )}
            {!detailLoading && error && (
              <div className="evm-desc">{error}</div>
            )}

            {/* 핵심 정보표: 일정(기간 전체) · 시간 · 장소 */}
            <dl className="evm-facts">
              <div className="evm-fact">
                <dt><Calendar size={15} />일정</dt>
                <dd>
                  {periodLabel}
                  {periodDays && <span className="evm-fact-sub">{periodDays}</span>}
                </dd>
              </div>
              <div className="evm-fact">
                <dt><Clock size={15} />시간</dt>
                <dd>{timeLabel.replace(/\s*[-~]\s*/, " – ")}</dd>
              </div>
              <div className="evm-fact">
                <dt><MapPin size={15} />장소</dt>
                <dd>
                  <span className="evm-fact-text">{loc}</span>
                  {hasValidLocation && (
                    <button
                      type="button"
                      className="evm-fact-link"
                      onClick={() => mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    >
                      지도 보기 <ChevronRight size={13} />
                    </button>
                  )}
                </dd>
              </div>
            </dl>

            {/* Description */}
            <div className="evm-section">
              <div className="evm-section-header">
                <div
                  className="evm-section-icon"
                  style={{ background: "#eff4ff" }}
                >
                  <Building2 size={15} color="#90C450" />
                </div>
                <div className="evm-section-title">행사 소개</div>
              </div>
              <div className="evm-desc">{desc}</div>
            </div>

            {/* Program Guide */}
            <div className="evm-section">
              <div className="evm-section-header has-action">
                <div className="evm-section-title-wrap">
                  <div
                    className="evm-section-icon"
                    style={{ background: "#fef3c7" }}
                  >
                    <Clock size={15} color="#f59e0b" />
                  </div>
                  <div className="evm-section-title">프로그램 안내</div>
                </div>
              </div>
              <div className="evm-guide-grid">
                <div className="evm-guide-panel">
                  <div className="evm-guide-panel-head">
                    <div className="evm-guide-panel-title">일자 선택</div>
                    <span className="evm-guide-pill">
                      총 {dayList.length}일 · {totalProgramCount}개
                    </span>
                  </div>
                  <div className="evm-guide-day-list" ref={dayListRef}>
                    {dayList.length === 0 ? (
                      <div className="evm-guide-empty">선택 가능한 일자가 없습니다.</div>
                    ) : (
                      dayList.map((day) => (
                        <button
                          key={day.key}
                          ref={(el) => {
                            if (el) dayItemRefs.current[day.key] = el;
                          }}
                          type="button"
                          className={`evm-guide-day-item${effectiveDateKey === day.key ? " active" : ""}`}
                          onClick={() => setSelectedDateKey(day.key)}
                        >
                          <div className="evm-guide-date-chip">
                            <div className="evm-guide-date-day">{day.key.slice(8, 10)}</div>
                            <div className="evm-guide-date-week">{day.weekday}요일</div>
                          </div>
                          <div className="evm-guide-day-info">
                            <div className="evm-guide-day-title">
                              {day.index}일차 · {day.label}
                            </div>
                            <div className="evm-guide-day-sub">{day.count}개 프로그램</div>
                          </div>
                          <span className="evm-guide-day-count">{day.count}개</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
                <div className="evm-guide-panel">
                  <div className="evm-guide-panel-head">
                    <div className="evm-guide-panel-title">
                      {effectiveDateKey
                        ? `${dayList.find((d) => d.key === effectiveDateKey)?.index ?? 1}일차 · ${formatDateKeyLabel(effectiveDateKey)} 일정`
                        : "일정"}
                    </div>
                    <span className="evm-guide-pill">{selectedPrograms.length}개 프로그램</span>
                  </div>
                  <div className="evm-guide-program-scroll">
                    {programGroups.every((group) => group.items.length === 0) ? (
                      <div className="evm-guide-empty">등록된 프로그램이 없습니다.</div>
                    ) : (
                      programGroups.map((group) => (
                        <div key={group.period} className="evm-guide-program-group">
                          <div className="evm-guide-period">{group.period}</div>
                          {group.items.length > 0 && (
                            <div className="evm-guide-program-list">
                              {group.items.map((item) => {
                                // 진행 중뿐 아니라 예정·종료 프로그램도 상세를 볼 수 있게 한다 (상태는 흐린 표시로 구분)
                                const isClickable = Boolean(item.programId);
                                const isInactive = item.status === "done" || item.status === "upcoming";
                                return (
                                <div
                                  key={item.id}
                                  className={`evm-guide-program-item${isClickable ? " clickable" : ""}${isInactive ? " inactive" : ""}`}
                                  role={isClickable ? "button" : undefined}
                                  tabIndex={isClickable ? 0 : undefined}
                                  onClick={
                                    isClickable
                                      ? () => handleViewProgramDetail(item.programId, item.category)
                                      : undefined
                                  }
                                  onKeyDown={
                                    isClickable
                                      ? (e) => {
                                          if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            handleViewProgramDetail(item.programId, item.category);
                                          }
                                        }
                                      : undefined
                                  }
                                >
                                  <div className={`evm-guide-program-dot ${item.status}`} />
                                  <div className="evm-guide-program-body">
                                    <div className="evm-guide-program-name">{item.title}</div>
                                    <div className="evm-guide-program-meta">
                                      <span className="evm-guide-program-meta-item">
                                        <Clock size={12} /> {item.timeText}
                                      </span>
                                      <span className="evm-guide-program-meta-item">
                                        <MapPin size={12} /> {item.place}
                                      </span>
                                    </div>
                                  </div>
                                  <span className="evm-guide-program-status">
                                    {item.status === "done"
                                      ? "완료"
                                      : item.status === "live"
                                        ? "진행 중"
                                        : "예정"}
                                  </span>
                                </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Speakers */}
            {visibleSpeakerCards.length > 0 && (
              <div className="evm-section">
                <div className="evm-section-header">
                  <div
                    className="evm-section-icon"
                    style={{ background: "#fce7f3" }}
                  >
                    <Mic2 size={15} color="#e11d48" />
                  </div>
                  <div className="evm-section-title">연사 정보</div>
                </div>
                <div className="evm-speakers">
                  {visibleSpeakerCards.map((sp, i) => (
                    <div className="evm-speaker-card" key={i}>
                      <div
                        className="evm-speaker-avatar"
                        style={{
                          background: sp.bg || sp.color,
                          color: sp.bg ? sp.color : "#fff",
                        }}
                      >
                        {sp.avatar}
                      </div>
                      <div>
                        <div className="evm-speaker-name">{sp.name}</div>
                        <div className="evm-speaker-role">{sp.role}</div>
                        <div className="evm-speaker-topic">{sp.topic}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Participation */}
            <div className="evm-section">
              <div className="evm-section-header">
                <div
                  className="evm-section-icon"
                  style={{ background: "#ecfdf5" }}
                >
                  <Users size={15} color="#3a4520" />
                </div>
                <div className="evm-section-title">일일 참가 현황</div>
              </div>
              <div className="evm-participants-bar">
                <div className="evm-part-header">
                  <div className="evm-part-count">{(todayParticipantCount ?? 0).toLocaleString()}명<span>/{dailyBaselineDisplay.toLocaleString()}명(사전등록자/행사일)</span></div>
                  <div className="evm-part-pct">{dailyProgressPct}%</div>
                </div>
                <div className="evm-part-track">
                  <div className="evm-part-fill" style={{ width: `${dailyProgressBarPct}%` }} />
                </div>
                <div
                  className="evm-part-note"
                  style={{
                    marginTop: 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <span>누적 참여 현황</span>
                  <span>
                    {(totalParticipantCount ?? 0).toLocaleString()}명/{(preregistrationCount ?? 0).toLocaleString()}명(총 참가자/사전등록자) {cumulativePct}%
                  </span>
                </div>
              </div>
            </div>

            {/* Location & Transport */}
            <div className="evm-section" ref={mapSectionRef}>
              <div className="evm-section-header">
                <div
                  className="evm-section-icon"
                  style={{ background: "#f3e8ff" }}
                >
                  <Navigation size={15} color="#8b5cf6" />
                </div>
                <div className="evm-section-title">위치 및 교통 안내</div>
              </div>

              <div className="evm-map-placeholder">
                {hasValidLocation ? (
                  <iframe
                    title="행사 위치 지도"
                    src={mapEmbedUrl}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="evm-map-placeholder-inner">
                    <MapPin size={28} />
                    주소 정보가 없습니다.
                  </div>
                )}
              </div>

              <div className="evm-address">
                <MapPin size={14} color="#90C450" />
                {loc}
              </div>
              {hasValidLocation && (
                <div className="evm-map-links">
                  <a
                    className="evm-map-link"
                    href={kakaoMapUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    카카오맵
                    <ExternalLink size={12} />
                  </a>
                  <a
                    className="evm-map-link"
                    href={naverMapUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    네이버맵
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}
              {/* 교통 안내: 상단 정보표와 같은 라벨 | 내용 형식, 아이콘은 회색으로 통일 */}
              <dl className="evm-facts evm-facts--text">
                <div className="evm-fact">
                  <dt><Train size={15} />지하철</dt>
                  <dd>{subwayGuide}</dd>
                </div>
                <div className="evm-fact">
                  <dt><Bus size={15} />버스</dt>
                  <dd>{busGuide}</dd>
                </div>
                <div className="evm-fact">
                  <dt><Car size={15} />자동차</dt>
                  <dd>{carGuide}</dd>
                </div>
              </dl>
            </div>

            {/* Files */}
            {detail?.files && detail.files.length > 0 && (
              <div className="evm-section">
                <div className="evm-section-header">
                  <div
                    className="evm-section-icon"
                    style={{ background: "#fff7ed" }}
                  >
                    <Download size={15} color="#ea580c" />
                  </div>
                  <div className="evm-section-title">관련 자료</div>
                </div>
                <div className="evm-files">
                  {detail.files.map((f, i) => (
                    <div className="evm-file-row" key={i}>
                      <Download size={14} color="#7B7266" />
                      <div className="evm-file-name">{f.name}</div>
                      <div className="evm-file-size">{f.size}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Contact / Organizer */}
            <div className="evm-section">
              <div className="evm-section-header">
                <div
                  className="evm-section-icon"
                  style={{ background: "#f0fdf4" }}
                >
                  <Phone size={15} color="#90C450" />
                </div>
                <div className="evm-section-title">주최 및 문의</div>
              </div>
              {/* 주최 및 문의: 같은 표 형식, 전화·이메일은 눌러서 바로 연결 */}
              <dl className="evm-facts">
                <div className="evm-fact">
                  <dt><Building2 size={15} />주최</dt>
                  <dd>{organizerName}</dd>
                </div>
                <div className="evm-fact">
                  <dt><Phone size={15} />전화</dt>
                  <dd>
                    {organizerPhone !== "정보 없음" ? (
                      <a className="evm-fact-anchor" href={`tel:${organizerPhone.replace(/[^\d+]/g, "")}`}>{organizerPhone}</a>
                    ) : organizerPhone}
                  </dd>
                </div>
                <div className="evm-fact">
                  <dt><Mail size={15} />이메일</dt>
                  <dd>
                    {organizerEmail !== "정보 없음" ? (
                      <a className="evm-fact-anchor" href={`mailto:${organizerEmail}`}>{organizerEmail}</a>
                    ) : organizerEmail}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
          </div>

          {/* Sticky CTA */}
          <div className="evm-cta-bar">
            <div>
              <div className="evm-cta-price-label">참가비</div>
              <div className="evm-cta-price">
                {fee === null
                  ? "정보 없음"
                  : fee === 0
                    ? "무료"
                    : `${fee.toLocaleString()}원`}
              </div>
              {regError && (
                <div style={{ fontSize: "12px", color: "#b91c1c", marginTop: 4 }}>
                  {regError}
                </div>
              )}
            </div>
            <div className="evm-cta-actions">
              <button className="evm-btn-secondary" onClick={handleShare}>
                <Share2 size={16} />
                공유
              </button>
              {(() => {
                const eventEnded = statusLabel === "ENDED" || statusLabel === "CLOSED";
                const eventUpcoming = statusLabel === "PLANNED" || statusLabel === "UPCOMING";
                const eventInactive = eventEnded || eventUpcoming;
                if (regLoading) return (
                <button
                  className="evm-btn-primary"
                  disabled={detailLoading || regLoading}
                >
                  로딩중
                </button>
                );
                if (eventInactive) return (
                <button
                  className="evm-btn-primary"
                  disabled
                  style={{ background: "#D3CABB", color: "#A39A8E", boxShadow: "none", cursor: "not-allowed" }}
                >
                  {eventEnded ? "행사 종료" : "행사 예정"}
                </button>
                );
                if (canApply) return (
                <button
                  className="evm-btn-primary"
                  onClick={handleApply}
                  disabled={detailLoading || regLoading}
                >
                  <Ticket size={18} strokeWidth={2.2} />
                  참가 신청
                </button>
                );
                if (canCancel) return (
                <button
                  className="evm-btn-primary"
                  style={{
                    background: "#3a4520",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
                  }}
                  onClick={handleCancel}
                  disabled={detailLoading || regLoading}
                >
                  <CheckCircle size={14} />
                  신청 취소
                </button>
                );
                return null;
              })()}
            </div>
          </div>
          {/* /evm-cta-bar */}

          </div>
          {/* /evm-right-panel */}
        </div>
        {/* /evm-modal */}
      </div>
      {/* /evm-overlay */}
    </>
  );
}
