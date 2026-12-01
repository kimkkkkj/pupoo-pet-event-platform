# 단일 서버 배포 (AWS Lightsail + kgjdev.com/pupoo)

Lightsail 서버 1대에 docker compose로 전부 올린다. EKS 구성(`k8s/`)은 월 $150 이상이라 쓰지 않는다.
한 도메인(`kgjdev.com`)에서 **경로로 프로젝트를 나눈다**: `/pupoo` → 이 프로젝트, `/mama` → 다른 프로젝트(나중에).

```
브라우저 ──HTTPS──> web (Caddy :443, 인증서 자동 발급)
                     ├─ kgjdev.com/            → /pupoo/ 로 이동 (나중에 소개 페이지로 교체 가능)
                     ├─ kgjdev.com/pupoo/      → 프론트 빌드 파일 (React, basename=/pupoo)
                     ├─ kgjdev.com/pupoo/api/* ─┐
                     ├─ kgjdev.com/pupoo/uploads/* ─┴→ /pupoo 를 떼고 backend:8080 으로
                     └─ kgjdev.com/mama/       → (나중에) 다른 프로젝트
                                                  backend ─┬─ ai:8000
                                                           ├─ mysql:3306 (최초 실행 시 스키마 + 데모 데이터 자동 적재)
                                                           └─ redis:6379
```

| 항목 | 비용 |
|---|---|
| 서버: AWS Lightsail 2GB / 2 vCPU / 60GB (서울) | $12/월 |
| 도메인: Cloudflare `kgjdev.com` | 약 $10.5/년 |
| HTTPS 인증서: Caddy + Let's Encrypt | 0원 |
| 인증 메일 (AWS SES) | 1,000통당 $0.10, 사실상 0원 |
| 인증 문자 | dev 모드, 0원 (화면에 인증번호 자동 입력) |
| AI 챗봇 (Bedrock Nova Micro) | 사용량 기준, 거의 0 |
| AI 포스터 (Gemini 3 Pro 가 한글까지 디자인, 사이트 전체 하루 2장 · IP당 하루 2장) | 최대 약 $8/월 (Pixely 와 같은 Gemini 선불 크레딧) |

> AWS 콘솔 → Billing → **Budgets** 에서 월 $20 정도로 알림을 걸어 둘 것 (Lightsail $12 포함).

### 경로 설정이 들어간 곳 (참고)
| 위치 | 값 |
|---|---|
| `deploy/.env` | `DOMAIN=kgjdev.com`, `BASE_PATH=/pupoo` |
| 프론트 빌드 (`web.Dockerfile`) | `VITE_BASE_PATH=/pupoo` → Vite `base`, 라우터 `basename` / `VITE_API_BASE_URL=/pupoo` → API 호출이 `/pupoo/api/...` |
| 백엔드 (`docker-compose.yml`) | 프론트 주소·업로드 주소·메일 링크 `https://kgjdev.com/pupoo`, 리프레시 쿠키 경로 `/pupoo/api/auth` |
| `Caddyfile` | `/pupoo/api/*` 는 `/pupoo` 를 떼고 백엔드로, `/pupoo/*` 는 프론트 파일로 |

로컬 개발(`npm run dev`)은 `VITE_BASE_PATH` 가 없어서 지금처럼 루트(`/`)에서 동작한다.

---

## 1. Lightsail 방화벽 열기
Lightsail 콘솔 → 인스턴스 **kgjdev** → **Networking** 탭 → **IPv4 Firewall** → **+ Add rule**

| Application | Protocol | Port | 상태 |
|---|---|---|---|
| SSH | TCP | 22 | 기본으로 열려 있음 |
| HTTP | TCP | 80 | 기본으로 열려 있음 (인증서 발급에 필요) |
| **HTTPS** | TCP | **443** | **추가해야 함** |

- IPv6 Firewall 도 켜져 있으면 같은 규칙(443)을 추가한다.
- 고정 IP(Static IP)가 인스턴스에 붙어 있는지 Networking 탭에서 확인한다 (붙어 있으면 무료).

## 2. Cloudflare DNS 레코드
Cloudflare → **kgjdev.com** → **DNS** → **Records** → **Add record**

| Type | Name | IPv4 address | Proxy status |
|---|---|---|---|
| A | `@` | Lightsail 고정 IP | **DNS only (회색 구름)** |
| A | `www` | Lightsail 고정 IP | **DNS only (회색 구름)** |

- 주황 구름(Proxied)으로 두면 Caddy 인증서 발급과 충돌할 수 있으니 **꼭 회색**으로 둔다.
- `www.kgjdev.com` 으로 들어오면 `kgjdev.com` 으로 자동 이동된다.
- 내 PC에서 확인: `nslookup kgjdev.com` → 고정 IP가 나오면 된다 (보통 몇 분 안에 반영).

## 3. 서버 접속 (Windows)
1. Lightsail 콘솔 오른쪽 위 계정 메뉴 → **Account** → **SSH keys** → **서울(ap-northeast-2)** 의 **Default key** 다운로드
   → `LightsailDefaultKey-ap-northeast-2.pem`
2. 키 파일을 `C:\Users\<사용자>\.ssh\` 로 옮기고, PowerShell 에서 권한을 내 계정만 읽게 바꾼다 (안 하면 ssh 가 거부함):
   ```powershell
   $key = "$env:USERPROFILE\.ssh\LightsailDefaultKey-ap-northeast-2.pem"
   icacls $key /inheritance:r
   icacls $key /grant:r "$($env:USERNAME):(R)"
   ```
3. 접속:
   ```powershell
   ssh -i $key ubuntu@<고정IP>
   ```
   (Lightsail 콘솔의 브라우저 SSH 버튼으로 접속해도 된다)

## 4. 서버 준비 (서버에서, 처음 1번)
```bash
sudo apt-get update && sudo apt-get -y upgrade

git clone https://github.com/kimkkkkj/pupoo-pet-event-platform.git
cd pupoo-pet-event-platform
git checkout feature/ai-poster

sudo bash deploy/server-setup.sh   # Docker 설치 + 스왑 4GB + 방화벽(22/80/443)
exit                                # 다시 접속해야 docker 그룹이 적용됨
```
- 저장소가 private 이면 `git clone` 할 때 GitHub 아이디와 **Personal Access Token**(비밀번호 자리에 입력)이 필요하다.
  GitHub → Settings → Developer settings → Fine-grained tokens → 이 저장소 Read-only(Contents) 권한으로 만든다.
- 다시 접속 후 `docker run --rm hello-world` 가 되면 준비 완료.

## 5. 환경 변수 채우기 (서버에서)
```bash
cd ~/pupoo-pet-event-platform/deploy
cp .env.example .env
cp backend.env.example backend.env
cp ai.env.example ai.env

# 비밀값 생성 (실행할 때마다 새 값이 나온다)
openssl rand -hex 16      # → .env 의 DB_PASSWORD, DB_ROOT_PASSWORD (각각 따로)
openssl rand -base64 48   # → backend.env 의 AUTH_JWT_SECRET, VERIFICATION_HASH_SALT (각각 따로)
openssl rand -hex 32      # → AI 내부 토큰: backend.env 의 AI_SERVICE_INTERNAL_TOKEN, AI_MODERATION_INTERNAL_TOKEN
                          #   + ai.env 의 PUPOO_AI_INTERNAL_TOKEN (세 곳 모두 같은 값)

nano .env          # DOMAIN=kgjdev.com, BASE_PATH=/pupoo 확인 + DB 비밀번호
nano backend.env   # JWT/SALT/AI 토큰 (메일은 처음엔 dev 그대로)
nano ai.env        # AI 토큰, Bedrock 용 AWS 키
```
- Bedrock 키는 **bedrock:InvokeModel 권한만 가진 IAM 사용자**를 새로 만들어 쓴다 (루트/관리자 키 금지).
  Bedrock 콘솔 → Model access 에서 Nova Micro(us-east-1) 가 허용돼 있어야 한다 (챗봇용).
- AI 포스터는 Gemini 를 쓴다: `ai.env` 의 `PUPOO_AI_POSTER_PROVIDER=gemini`, `PUPOO_AI_POSTER_GEMINI_API_KEY` (AI Studio 키).
  하루 장수는 사이트 전체 `PUPOO_AI_POSTER_DAILY_LIMIT`(ai.env), IP당 `AI_POSTER_DAILY_LIMIT_PER_IP`(backend.env). 둘 다 2. 사이트 전체 사용량은 `ai-data` 볼륨(`/app/data/poster_quota.json`)에 적혀서 재배포해도 그날 장수가 유지된다.
- 소셜 로그인을 쓰려면 카카오/구글/네이버 개발자 콘솔에 아래 Redirect URI 를 등록한다.
  - `https://kgjdev.com/pupoo/auth/kakao/callback`
  - `https://kgjdev.com/pupoo/auth/google/callback`
  - `https://kgjdev.com/pupoo/naver/callback`

## 6. 실행
```bash
cd ~/pupoo-pet-event-platform/deploy
docker compose up -d --build      # 첫 빌드는 15~30분 걸린다 (2GB 서버라 느림, 스왑 사용)
docker compose ps                 # 5개(mysql, redis, ai, backend, web) 모두 Up 인지
docker compose logs -f backend    # "Started ...Application" 이 나오면 준비 완료 (Ctrl+C 로 빠져나옴)
```
브라우저에서 **https://kgjdev.com/pupoo** 접속.

확인 순서:
1. `https://kgjdev.com` → `/pupoo/` 로 이동되는지
2. 메인 화면에 행사·공지 목록이 나오는지 (API 연결)
3. 새로고침(F5)해도 화면이 유지되는지 (예: `/pupoo/event/...` 에서)
4. 회원가입 → 로그인 → 새로고침 후에도 로그인 유지되는지 (리프레시 쿠키)
5. 관리자 로그인 `https://kgjdev.com/pupoo/admin/login`

## 7. 인증 메일 실제 발송 (AWS SES)
처음에는 `AUTH_EMAIL_PROVIDER=dev` 로 배포해서 사이트를 먼저 확인하고, SES 준비가 끝나면 바꾼다.

1. **리전**: AWS 콘솔 오른쪽 위를 **아시아 태평양(서울) ap-northeast-2** 로 바꾼다 (`AWS_REGION` 과 같아야 함).
2. **도메인 인증**: SES → Configuration → Identities → Create identity → **Domain** → `kgjdev.com`
   - Easy DKIM (RSA 2048) 선택 → 화면에 나오는 **CNAME 3개**를 Cloudflare DNS 에 그대로 추가 (DNS only)
   - 몇 분~1시간 뒤 상태가 **Verified** 가 되면 완료
3. **DMARC 레코드** (스팸함 방지): Cloudflare DNS 에 추가
   | Type | Name | Content |
   |---|---|---|
   | TXT | `_dmarc` | `v=DMARC1; p=none;` |
4. **샌드박스 해제 신청**: SES → Account dashboard → **Request production access**
   - Mail type: **Transactional**
   - Website URL: `https://kgjdev.com/pupoo`
   - 설명 예시 (영어로 작성):
     > This is a personal portfolio website (pet event platform). SES is used only to send sign-up verification codes and password reset codes to users who register on the site. Expected volume is under 50 emails per month. No marketing emails are sent. Bounces and complaints are monitored through the SES console, and repeated requests are rate-limited by the application.
   - 보통 하루 안에 답이 온다. 승인 전에는 SES 에서 인증한 주소로만 받을 수 있으니, 테스트하려면 Identities 에 **내 이메일 주소**도 추가해서 인증해 둔다.
5. **발송 전용 IAM 사용자**: IAM → Users → Create user (예: `pupoo-ses-sender`) → 인라인 정책:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": ["ses:SendEmail", "ses:SendRawEmail"],
       "Resource": "*"
     }]
   }
   ```
   → Security credentials → Access key 생성 → `backend.env` 의 `AWS_AUTH_MESSAGING_ACCESS_KEY_ID` / `AWS_AUTH_MESSAGING_SECRET_ACCESS_KEY` 에 입력
6. `backend.env` 에서 `AUTH_EMAIL_PROVIDER=aws-ses` 로 바꾸고 백엔드만 재시작:
   ```bash
   docker compose up -d backend
   docker compose logs -f backend | grep -i "SES email"
   ```
   회원가입에서 이메일 인증을 눌러 `SES email sent` 로그가 찍히고 메일이 오면 성공.

> 문자(SMS)는 `AUTH_SMS_PROVIDER=dev` 그대로 둔다. 실제 발송 없이 인증번호가 화면에 자동으로 채워져서,
> 보는 사람이 전화번호를 넣지 않고도 가입 흐름을 끝까지 체험할 수 있다.

## /pixely (같은 서버의 다른 프로젝트)
Pixely 는 별도 저장소(`kimkkkkj/pixely`)에서 자기 compose 로 띄우고, `pixely-web` 컨테이너만 이 compose 의 `pupoo_default` 네트워크에 붙인다.
이 저장소에서는 `Caddyfile` 의 `/pixely` 블록 하나만 관리한다. 설치 방법은 Pixely 저장소의 `deploy/README.md`.
Caddyfile 을 바꾼 뒤에는 web 만 다시 빌드한다: `docker compose up -d --build web`

## 나중에 /mama 추가하기
1. 그 프로젝트도 하위 경로(`/mama`)에서 동작하게 빌드한다 (Vite 라면 `base: "/mama/"` + 라우터 `basename`).
2. `Caddyfile` 의 `/mama` 주석 블록을 풀고, 그 프로젝트 컨테이너를 같은 compose 네트워크에 붙인다.
3. 같은 도메인이라 **localStorage·쿠키를 두 프로젝트가 같이 쓴다.** 키 이름이 겹치지 않게(예: `pupoo_` 접두사) 한다.

## 운영 명령어
```bash
cd ~/pupoo-pet-event-platform/deploy

# 코드 업데이트 후 다시 배포
git pull && docker compose up -d --build

# 로그
docker compose logs -f --tail=200 backend
docker compose logs -f --tail=200 web
docker compose logs -f --tail=200 ai

# 메모리 사용량
docker stats --no-stream
free -h

# DB 백업
docker compose exec mysql sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" pupoo' > ~/backup_$(date +%F).sql

# 데모 데이터로 완전히 초기화 (DB 볼륨 삭제 → 다음 실행 때 스키마+시드 다시 적재)
docker compose down
docker volume rm pupoo_mysql-data
docker compose up -d
```

## 문제 해결
- **HTTPS 인증서 발급 실패**: `docker compose logs web` 확인. DNS A 레코드가 고정 IP인지, Cloudflare 구름이 회색인지, Lightsail 방화벽에 80·443 이 열려 있는지 확인.
- **화면은 나오는데 목록이 비어 있음 / 404**: 브라우저 개발자도구 Network 에서 요청 주소가 `/pupoo/api/...` 인지 확인. `/api/...` 로 나가면 web 이미지를 다시 빌드한다 (`docker compose up -d --build web`).
- **새로고침하면 로그인이 풀림**: 응답 헤더의 `Set-Cookie` 에 `Path=/pupoo/api/auth` 와 `Secure` 가 있는지 확인.
- **빌드 중 서버가 멈춤**: 메모리 부족. `free -h` 로 스왑 4GB 가 잡혀 있는지 확인하고, 한 번에 하나씩 빌드한다: `docker compose build backend && docker compose build ai && docker compose build web && docker compose up -d`
- **backend가 계속 재시작됨**: `docker compose logs backend` 에서 DB 접속 오류나 필수 환경 변수 누락을 확인.
- **인증 메일 실패 (`SES email failed`)**: 로그의 reason 확인. `not verified` 면 도메인 인증 미완료 또는 아직 샌드박스(받는 주소 미인증), `AccessDenied` 면 IAM 권한/키, 리전이 SES 도메인을 만든 리전과 같은지 확인.
- **메일이 스팸함으로 감**: DKIM Verified 상태와 `_dmarc` TXT 레코드 확인.
