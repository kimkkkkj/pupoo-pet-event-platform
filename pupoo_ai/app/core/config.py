from pathlib import Path
import re

try:
    from pydantic_settings import BaseSettings, SettingsConfigDict
except ImportError:  # pragma: no cover
    from pydantic.v1 import BaseSettings  # type: ignore

    SettingsConfigDict = None  # type: ignore

# pupoo_ai/app/core/config.py -> parents[2] == pupoo_ai 패키지 루트 (cwd와 무관하게 .env 로드)
_DOTENV_PATH = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    # 기능: 런타임 설정값을 타입 안전하게 보관한다.
    # 설명: 외부 의존성 정보와 기능 활성화 값을 이 객체에 모아 공통 기준으로 사용한다.
    # 흐름: 환경 변수 로드 -> 타입 변환 -> settings 싱글톤으로 노출.
    service_name: str = "pupoo-ai"
    internal_token: str = ""
    previous_internal_tokens: str = ""
    log_level: str = "INFO"
    anthropic_api_key: str = ""
    aws_region: str = "us-east-1"
    bedrock_model_id: str = "us.amazon.nova-micro-v1:0"
    # 챗봇 LLM provider 선택: "bedrock"(기본, 유료 AWS) | "openai"(OpenAI 호환 — Gemini/Groq 등 무료 가능)
    chatbot_provider: str = "bedrock"
    chatbot_api_key: str = ""
    chatbot_base_url: str = ""
    chatbot_model: str = ""
    # 게시판 검열 방식: "rag"(기본, watsonx+Milvus) | "llm"(OpenAI 호환 LLM 판정 — chatbot_* 설정 재사용)
    moderation_provider: str = "rag"
    db_url: str = ""
    db_host: str = ""
    db_port: int = 3306
    db_user: str = ""
    db_password: str = ""
    db_name: str = ""
    db_charset: str = "utf8mb4"
    db_connect_timeout: int = 5
    db_read_timeout: int = 10
    db_write_timeout: int = 10
    db_ssl_ca: str = ""
    congestion_model_enabled: bool = True
    congestion_model_dir: str = ""
    backend_base_url: str = ""
    backend_timeout_seconds: float = 15.0
    moderation_timeout_seconds: float = 6.0
    poster_provider: str = "free"
    poster_openai_model: str = "dall-e-3"
    poster_openai_base_url: str = "https://api.openai.com/v1"
    # "bedrock": Stability Stable Image Core(1장 약 $0.04, us-west-2). Nova Canvas는 AWS에서 레거시로 막혔다.
    poster_bedrock_model: str = "stability.stable-image-core-v1:1"
    poster_bedrock_region: str = "us-west-2"
    poster_bedrock_quality: str = "standard"
    # free provider: 토큰 없으면 Pillow 디자인 배경, 토큰 있으면 AI 배경 + Pillow 한글 합성
    poster_free_base_url: str = "https://image.pollinations.ai/prompt"
    poster_free_model: str = "flux"
    poster_free_token: str = ""
    # "cloudflare": Cloudflare Workers AI FLUX (무료 한도 하루 1만 뉴런 ≈ 100장 이상)
    poster_cf_account_id: str = ""
    poster_cf_api_token: str = ""
    poster_cf_model: str = "@cf/black-forest-labs/flux-1-schnell"
    # "gemini": Gemini 3 Pro Image 가 한글 글자까지 넣어 포스터 전체를 디자인 (1장 약 $0.13, 유료)
    #           실패하면 Gemini 2.5 Flash Image 배경 + Pillow 한글 합성 (1장 약 $0.04)
    poster_gemini_api_key: str = ""
    poster_gemini_poster_model: str = "gemini-3-pro-image"   # 비우면 전체 디자인을 끄고 배경 + 합성만
    poster_gemini_model: str = "gemini-2.5-flash-image"
    poster_default_width: int = 400
    poster_default_height: int = 847
    poster_storage_prefix: str = "posters/generated"
    poster_timeout_seconds: float = 45.0
    # true면 AI 서버는 저장하지 않고 완성 이미지를 응답에 담아 보낸다(저장은 백엔드가 업로드와 같은 방식으로 처리).
    poster_return_image: bool = True
    # 하루(한국 시간) 최대 생성 장수. 유료 모델 비용이 새지 않게 막는다. 0이면 제한 없음.
    poster_daily_limit: int = 30
    # 하루 사용량을 적는 파일. 비우면 코드 옆 data/poster_quota.json (컨테이너를 다시 만들면 사라진다).
    # 배포에서는 도커 볼륨 경로(/app/data/poster_quota.json)를 넣어 재배포해도 그날 사용량이 유지되게 한다.
    poster_quota_path: str = ""

    # watsonx.ai 설정 (RAG용)
    watsonx_api_key: str = ""
    watsonx_url: str = ""
    watsonx_project_id: str = ""
    watsonx_region: str = ""
    watsonx_llm_id: str = ""
    # 기본: Granite 278M 다국어 (출력 차원 768). 모델 변경 시 dim·Milvus 컬렉션을 맞출 것.
    watsonx_embedding_model_id: str = "ibm/granite-embedding-278m-multilingual"
    watsonx_embedding_dim: int = 768

    # 기능: 정책 벡터 저장소인 Milvus 연결 정보를 정의한다.
    # 설명: moderation 정책 검색은 이 컬렉션을 기준으로 수행된다.
    # Milvus 설정 (셀프호스팅 Vector DB). Windows에서 localhost가 IPv6로 연결될 수 있어 127.0.0.1 권장
    milvus_host: str = "127.0.0.1"
    milvus_port: int = 19530
    milvus_tls: bool = False
    milvus_username: str | None = None
    milvus_password: str | None = None
    milvus_collection: str = "policy_vectors"

    if SettingsConfigDict is not None:
        model_config = SettingsConfigDict(
            env_file=_DOTENV_PATH,
            env_prefix="PUPOO_AI_",
            case_sensitive=False,
            extra="ignore",
        )
    else:
        class Config:
            env_prefix = "PUPOO_AI_"
            case_sensitive = False
            extra = "ignore"
            env_file = str(_DOTENV_PATH)


settings = Settings()


def configured_internal_tokens() -> list[str]:
    raw_values = [settings.internal_token, settings.previous_internal_tokens]
    tokens: list[str] = []
    for raw_value in raw_values:
        if raw_value is None:
            continue
        for token in re.split(r"[,;\r\n]+", raw_value):
            normalized = token.strip()
            if normalized and normalized not in tokens:
                tokens.append(normalized)
    return tokens
