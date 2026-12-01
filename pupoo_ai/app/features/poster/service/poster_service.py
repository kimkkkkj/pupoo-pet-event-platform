import base64
import io
import logging
from functools import lru_cache
from pathlib import Path
from typing import Callable

from pupoo_ai.app.core.config import settings
from pupoo_ai.app.features.poster.dto.provider import PosterProviderRequest
from pupoo_ai.app.features.poster.dto.request import PosterGenerateRequest
from pupoo_ai.app.features.poster.dto.response import PosterGenerateResponse
from pupoo_ai.app.features.poster.prompts.poster_prompt_builder import (
    PosterPromptBuildResult,
    PosterPromptInput,
    build_poster_prompt,
)
from pupoo_ai.app.features.poster.provider.image_provider import PosterImageProvider
from pupoo_ai.app.features.poster.provider.openai_image_provider import (
    OpenAIPosterImageProvider,
)
from pupoo_ai.app.features.poster.provider.provider_exceptions import (
    PosterProviderError,
)
from pupoo_ai.app.features.poster.service.daily_quota import PosterDailyQuota
from pupoo_ai.app.features.poster.provider.stub_image_provider import (
    StubPosterImageProvider,
)
from pupoo_ai.app.infrastructure.poster_storage import (
    PosterObjectStorageAdapter,
    resolve_public_url,
)
from pupoo_ai.app.infrastructure.storage import StorageAdapter, StorageReference

logger = logging.getLogger(__name__)


class PosterStorageError(Exception):
    def __init__(self, message: str, *, cause: Exception | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.cause = cause


class PosterService:
    def __init__(
        self,
        *,
        image_provider: PosterImageProvider,
        storage_adapter: StorageAdapter,
        prompt_builder: Callable[
            [PosterPromptInput],
            PosterPromptBuildResult,
        ] = build_poster_prompt,
        image_url_resolver: Callable[[StorageReference], str] | None = None,
        return_image_bytes: bool = False,
        daily_quota: PosterDailyQuota | None = None,
    ) -> None:
        self._return_image_bytes = return_image_bytes
        self._daily_quota = daily_quota
        self._image_provider = image_provider
        self._storage_adapter = storage_adapter
        self._prompt_builder = prompt_builder
        self._image_url_resolver = image_url_resolver

    def _release_quota(self) -> None:
        if self._daily_quota is not None:
            self._daily_quota.release()

    def generate_poster(
        self,
        request: PosterGenerateRequest,
    ) -> PosterGenerateResponse:
        validated = self._validate_request(request)

        logger.info(
            "Poster generation started. title=%s size=%s format=%s references=%d",
            validated.title,
            validated.size,
            validated.format,
            len(validated.reference_image_urls or []),
        )

        prompt_input = PosterPromptInput(
            title=validated.title,
            subtitle=validated.subtitle,
            date_text=validated.date_text,
            location_text=validated.location_text,
            tone=validated.tone,
            primary_color=validated.primary_color,
            secondary_color=validated.secondary_color,
            required_copy=validated.required_copy,
            reference_image_urls=[str(url) for url in validated.reference_image_urls],
            event_name=validated.event_name,
            description=validated.description,
            start_at=validated.start_at,
            end_at=validated.end_at,
            location=validated.location,
            extra_prompt=validated.extra_prompt,
        )
        prompt_result = self._prompt_builder(prompt_input)

        logger.info(
            "Poster prompt built. title=%s prompt_length=%d",
            validated.title,
            len(prompt_result.final_prompt),
        )

        overlay_date = _format_overlay_date(
            validated.start_at, validated.end_at
        ) or validated.date_text

        provider_request = PosterProviderRequest(
            prompt=prompt_result.final_prompt,
            size=validated.size,
            format=validated.format,
            reference_image_urls=validated.reference_image_urls,
            overlay_title=(validated.title or validated.event_name),
            overlay_subtitle=validated.subtitle,
            overlay_date=overlay_date,
            overlay_location=(validated.location or validated.location_text),
            tone=validated.tone,
            primary_color=validated.primary_color,
            secondary_color=validated.secondary_color,
        )

        # 한도를 넘으면 모델을 부르기 전에 막고, 생성에 실패하면 예약한 한 장을 돌려준다.
        if self._daily_quota is not None:
            self._daily_quota.acquire()
        try:
            provider_result = self._image_provider.generate_image(provider_request)
        except PosterProviderError:
            self._release_quota()
            logger.exception(
                "Poster provider failed. title=%s provider=%s",
                validated.title,
                getattr(self._image_provider, "provider_name", "unknown"),
            )
            raise
        except Exception as exc:
            self._release_quota()
            logger.exception(
                "Poster provider failed unexpectedly. title=%s provider=%s",
                validated.title,
                getattr(self._image_provider, "provider_name", "unknown"),
            )
            raise PosterProviderError(
                "포스터 이미지를 생성하지 못했습니다.",
                provider=getattr(self._image_provider, "provider_name", None),
                cause=exc,
            ) from exc

        logger.info(
            "Poster image generated. title=%s provider=%s model=%s width=%s height=%s",
            validated.title,
            provider_result.provider,
            provider_result.model,
            provider_result.width,
            provider_result.height,
        )

        if self._return_image_bytes:
            image_bytes, content_type = _compress_for_transfer(
                provider_result.image_bytes, provider_result.content_type
            )
            logger.info(
                "Poster image returned to caller. title=%s bytes=%d content_type=%s",
                validated.title,
                len(image_bytes),
                content_type,
            )
            return PosterGenerateResponse(
                prompt_used=prompt_result.final_prompt,
                revised_prompt=provider_result.revised_prompt,
                provider=provider_result.provider,
                model=provider_result.model,
                width=provider_result.width,
                height=provider_result.height,
                image_base64=base64.b64encode(image_bytes).decode("ascii"),
                content_type=content_type,
            )

        key_hint = f"{validated.title}.{validated.format}"

        try:
            storage_ref = self._storage_adapter.store_generated_file(
                content=provider_result.image_bytes,
                content_type=provider_result.content_type,
                key_hint=key_hint,
            )
        except Exception as exc:
            logger.exception(
                "Poster storage failed. title=%s provider=%s key_hint=%s",
                validated.title,
                provider_result.provider,
                key_hint,
            )
            raise PosterStorageError(
                "생성된 포스터 파일을 저장하지 못했습니다.",
                cause=exc,
            ) from exc

        logger.info(
            "Poster image stored. title=%s storage_key=%s",
            validated.title,
            storage_ref.key,
        )

        return PosterGenerateResponse(
            image_url=self._resolve_image_url(storage_ref),
            storage_key=storage_ref.key,
            prompt_used=prompt_result.final_prompt,
            revised_prompt=provider_result.revised_prompt,
            provider=provider_result.provider,
            model=provider_result.model,
            width=provider_result.width,
            height=provider_result.height,
            stored_name=Path(storage_ref.key).name,
        )

    def _validate_request(self, request: PosterGenerateRequest) -> PosterGenerateRequest:
        title = request.title.strip()
        if not title:
            raise ValueError("title must not be blank")
        return request.model_copy(update={"title": title})

    def _resolve_image_url(self, storage_ref: StorageReference) -> str:
        if self._image_url_resolver is not None:
            return self._image_url_resolver(storage_ref)
        return storage_ref.key


def _compress_for_transfer(image_bytes: bytes, content_type: str) -> tuple[bytes, str]:
    """응답 크기를 줄이려고 PNG 등은 JPEG로 바꾼다(백엔드 수신 한도 5MB)."""
    if content_type == "image/jpeg":
        return image_bytes, content_type
    try:
        from PIL import Image

        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        buffer = io.BytesIO()
        image.save(buffer, format="JPEG", quality=90, optimize=True)
        return buffer.getvalue(), "image/jpeg"
    except Exception:  # noqa: BLE001
        return image_bytes, content_type


def _format_overlay_date(start_at, end_at) -> str | None:
    if start_at is None:
        return None
    start_date = start_at.strftime("%Y.%m.%d")
    if end_at is None:
        return start_date
    end_date = end_at.strftime("%Y.%m.%d")
    return start_date if start_date == end_date else f"{start_date} ~ {end_date}"


def _build_provider() -> PosterImageProvider:
    provider_name = (settings.poster_provider or "stub").strip().lower()
    if provider_name == "openai":
        return OpenAIPosterImageProvider(
            model=settings.poster_openai_model,
            timeout_seconds=settings.poster_timeout_seconds,
        )
    if provider_name in {"bedrock", "nova"}:
        from pupoo_ai.app.features.poster.provider.bedrock_image_provider import (
            build_bedrock_provider,
        )

        return build_bedrock_provider()
    if provider_name == "cloudflare":
        from pupoo_ai.app.features.poster.provider.cloudflare_image_provider import (
            CloudflarePosterImageProvider,
        )

        return CloudflarePosterImageProvider(
            account_id=settings.poster_cf_account_id,
            api_token=settings.poster_cf_api_token,
            cf_model=settings.poster_cf_model,
            timeout_seconds=settings.poster_timeout_seconds,
        )
    if provider_name == "gemini":
        from pupoo_ai.app.features.poster.provider.gemini_image_provider import (
            GeminiPosterImageProvider,
        )

        return GeminiPosterImageProvider(
            api_key=settings.poster_gemini_api_key,
            poster_model=settings.poster_gemini_poster_model,
            gemini_model=settings.poster_gemini_model,
            timeout_seconds=settings.poster_timeout_seconds,
        )
    if provider_name in {"free", "pollinations"}:
        from pupoo_ai.app.features.poster.provider.free_image_provider import (
            FreePosterImageProvider,
        )

        return FreePosterImageProvider(
            model=settings.poster_free_model,
            base_url=settings.poster_free_base_url,
            timeout_seconds=settings.poster_timeout_seconds,
            token=settings.poster_free_token,
        )
    return StubPosterImageProvider()


def _quota_path() -> Path:
    configured = (settings.poster_quota_path or "").strip()
    if configured:
        return Path(configured)
    return Path(__file__).resolve().parents[4] / "data" / "poster_quota.json"


@lru_cache(maxsize=1)
def get_poster_service() -> PosterService:
    return PosterService(
        image_provider=_build_provider(),
        storage_adapter=PosterObjectStorageAdapter(base_dir=Path.cwd()),
        image_url_resolver=lambda reference: resolve_public_url(reference.key),
        return_image_bytes=settings.poster_return_image,
        daily_quota=PosterDailyQuota(
            limit=settings.poster_daily_limit,
            path=_quota_path(),
        ),
    )
