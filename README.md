# PUPOO

반려동물 박람회·페스티벌을 탐색하고 신청·결제까지 하는 행사 플랫폼.
사용자 사이트와 운영자용 관리자 콘솔로 구성. 실시간 혼잡도, 안내 챗봇,
포스터 자동 생성, 혼잡도 예측 등 AI 기능 탑재.

팀 프로젝트, **프론트엔드·UI/UX 단독 담당.**
사용자 사이트·관리자 콘솔 전 화면 설계·구현, 디자인 시스템, 반응형 작업.
추가로 담당 영역의 DB 연동, AI 기능(챗봇·포스터) 프론트 연동,
관리자에서 등록·수정한 공지·행사·갤러리 등 콘텐츠가 사용자 사이트에
실시간 반영되도록 하는 연동까지 진행.

**https://kgjdev.com/pupoo** — 사용자 사이트. 관리자 콘솔은 `/pupoo/admin/login`.

## 기술 스택
- Frontend — React, Vite, React Router
- DB — MySQL 8 (담당 영역 스키마·쿼리)
- AI — 안내 챗봇·포스터 생성 등 AI 기능 프론트 연동. LLM은 provider 교체 가능(AWS Bedrock / Groq·Gemini 등 OpenAI 호환)
- AI 포스터 — Gemini 3 Pro Image가 한글 제목·날짜·장소까지 넣어 포스터 전체를 디자인
- 배포 — AWS Lightsail 1대 + Docker Compose + Caddy(HTTPS 자동 발급, `kgjdev.com/pupoo` 경로로 라우팅)

## 주요 기능
**사용자** — 행사 탐색·신청, KakaoPay 결제/환불, 프로그램 신청·QR 입장,
커뮤니티(후기·갤러리·Q&A), 실시간 혼잡도·대기 현황, 안내 챗봇 '푸딩'.

**관리자** — 행사·참가자·결제 관리, 커뮤니티/신고 모더레이션, 통계 대시보드,
운영 보조 챗봇 '보리', AI 포스터 생성기, 혼잡도 예측 시각화.

## AI 포스터
행사 등록 화면에서 분위기·설명을 적고 누르면 포스터가 나온다.
- 처음엔 배경 그림만 AI로 그리고 한글은 Pillow로 얹었는데, 글자 배치가 고정이라 템플릿처럼 보였다.
  지금은 Gemini 3 Pro Image가 한글 타이포까지 포함해 한 장으로 디자인한다. 반려견·반려묘만 나오게 지시한다.
- 실패하면 Gemini Flash 배경 + Pillow 한글 합성 → 무료 배경 순서로 대신해서, 포스터가 안 나오는 일은 없다.
  백엔드가 60초 안에 답을 받아야 해서 대체 경로는 한 번만 시도한다.
- 유료 모델이라 하루 2장(사이트 전체) · IP당 2장으로 막는다. 사용량은 도커 볼륨에 적어서 재배포해도 그날 장수가 유지된다.
- 20~30초 걸려서, 기다리는 동안 단계 표시와 "거의 다 됐어요. 조금만 더 기다려 주세요" 같은 안내가 시간에 따라 바뀐다.

## 주요 화면

### 사용자 사이트
| 홈 | 행사 상세 | 결제 (KakaoPay) |
|:---:|:---:|:---:|
| <img width="1919" height="914" alt="홈" src="https://github.com/user-attachments/assets/d3d6419e-79f9-4078-b221-c1d5f5ebb667" />| <img width="1919" height="912" alt="행사" src="https://github.com/user-attachments/assets/6d7ab382-e63d-49f1-af1e-ee5c1f87d249" />| <img alt="결제" src="docs/screenshots/payment.jpg" /> |
| **안내 챗봇 '푸딩'** | **커뮤니티(후기·갤러리·Q&A)** | **실시간 혼잡도·대기** |
| <img alt="안내 챗봇 푸딩" src="docs/screenshots/chatbot-pudding.jpg" /> | <img width="1905" height="914" alt="게시" src="https://github.com/user-attachments/assets/a26544dc-132e-4e87-a3f4-fc4d08cc1460" /> | <img width="1905" height="923" alt="실시간" src="https://github.com/user-attachments/assets/9d5f17d7-4bce-4ce1-81b3-6182fc88b78d" />|

### 관리자 콘솔
| 대시보드 | 행사 관리 | 참가자/결제 관리 |
|:---:|:---:|:---:|
| <img alt="대시보드" src="docs/screenshots/admin-dashboard.jpg" /> | <img alt="행사 관리" src="docs/screenshots/admin-event.jpg" /> | <img alt="결제 관리" src="docs/screenshots/admin-payment.jpg" /> |

| **AI 포스터 생성** | **AI 게시판 검열** | **운영 챗봇 '보리'** |
|:---:|:---:|:---:|
| <img width="300" alt="Gemini 3 Pro 가 만든 행사 포스터" src="docs/screenshots/ai-poster.jpg" /><br>Gemini 3 Pro 가 한글까지 디자인한 포스터 | <img alt="AI 게시판 검열" src="docs/screenshots/admin-moderation.jpg" /> | <img alt="운영 챗봇 보리" src="docs/screenshots/admin-chatbot-bori.jpg" /> |

## 배포
서버 한 대(Lightsail 2GB)에 MySQL · Redis · AI 서버 · 백엔드 · 웹(Caddy)을 docker compose로 올린다.
한 도메인에서 경로로 프로젝트를 나눠서, 같은 서버의 [Pixely](https://github.com/kimkkkkj/pixely)도 `kgjdev.com/pixely`로 함께 서비스한다.
순서 · 비용 · 운영 명령은 [deploy/README.md](deploy/README.md).
