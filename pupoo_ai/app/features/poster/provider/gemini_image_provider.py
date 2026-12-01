"""Gemini(나노바나나) 포스터 provider.

1) 기본: Gemini 3 Pro Image 가 한글 제목 · 날짜 · 장소까지 넣어 포스터 전체를 디자인한다 (1장 약 $0.13).
   한글 타이포가 정확하고 그림과 글자가 한 디자인으로 나온다.
2) 실패하면: Gemini 2.5 Flash Image 로 배경만 그리고, 무료 provider 와 같은 Pillow 합성으로 글자를 얹는다.
   이것도 안 되면 Pollinations → 그라데이션 배경. 포스터가 아예 안 나오는 일은 없다.
백엔드가 60초 안에 답을 받아야 해서, 1)이 실패한 뒤의 대체 경로는 짧게 한 번만 시도한다.
"""

from __future__ import annotations

import base64
import io
import logging

import httpx
from PIL import Image

from pupoo_ai.app.features.poster.dto.provider import PosterProviderRequest, PosterProviderResult
from pupoo_ai.app.features.poster.provider.cloudflare_image_provider import CloudflarePosterImageProvider
from pupoo_ai.app.features.poster.provider.free_image_provider import (
    _FORMAT_TO_CONTENT_TYPE,
    _PIL_FORMAT,
    _SIZE_TO_DIMENSIONS,
    FreePosterImageProvider,
)

logger = logging.getLogger(__name__)

_GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
# Gemini 가 받는 비율
_RATIOS = {"1:1": 1.0, "3:4": 3 / 4, "4:3": 4 / 3, "2:3": 2 / 3, "3:2": 3 / 2, "4:5": 4 / 5, "5:4": 5 / 4, "9:16": 9 / 16, "16:9": 16 / 9}

_PETS_ONLY = "Main subjects are real companion pets (dogs and cats) only. No wild animals, no reindeer, no mascots."
_STYLE = (
    "Style: high-end editorial illustration, cinematic soft lighting, rich fur and texture detail, "
    "cohesive and elegant color palette, modern and premium, not clipart."
)


def _nearest_ratio(width: int, height: int) -> str:
    target = width / height
    return min(_RATIOS, key=lambda k: abs(_RATIOS[k] - target))


def _clean(text: str | None) -> str:
    return (text or "").replace('"', "'").strip()


class GeminiPosterImageProvider(FreePosterImageProvider):
    provider_name = "gemini"

    def __init__(
        self,
        *,
        api_key: str,
        gemini_model: str = "gemini-2.5-flash-image",
        poster_model: str = "gemini-3-pro-image",
        timeout_seconds: float = 45.0,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        super().__init__(timeout_seconds=timeout_seconds)
        self._api_key = (api_key or "").strip()
        self._gemini_model = gemini_model
        self._poster_model = (poster_model or "").strip()
        self._transport = transport   # 테스트용
        self._background_attempts = 2

    # ───────── 1) 포스터 전체 디자인 ─────────

    def generate_image(self, request: PosterProviderRequest) -> PosterProviderResult:
        if self._api_key and self._poster_model:
            try:
                return self._full_poster(request)
            except Exception as exc:  # noqa: BLE001
                logger.warning("Gemini full poster failed, falling back to background + text: %s", exc)
                self._background_attempts = 1   # 60초 안에 끝나도록 대체 경로는 한 번만
        try:
            return super().generate_image(request)
        finally:
            self._background_attempts = 2

    def _full_poster(self, request: PosterProviderRequest) -> PosterProviderResult:
        width, height = _SIZE_TO_DIMENSIONS[request.size]
        image = self._fetch_gemini(
            self._poster_model,
            self._poster_prompt(request, width, height),
            _nearest_ratio(width, height),
            image_size="2K",
            timeout=40.0,
        )
        image = CloudflarePosterImageProvider._cover(image, width, height)
        fmt = request.format
        buffer = io.BytesIO()
        image.save(buffer, format=_PIL_FORMAT[fmt], **({"quality": 92} if fmt in {"jpeg", "webp"} else {}))
        return PosterProviderResult(
            image_bytes=buffer.getvalue(),
            content_type=_FORMAT_TO_CONTENT_TYPE[fmt],
            provider=self.provider_name,
            model=f"gemini:{self._poster_model}",
            revised_prompt=request.prompt,
            width=width,
            height=height,
            raw_metadata={"size": request.size, "format": fmt, "compose": "gemini_full_poster"},
        )

    @staticmethod
    def _poster_prompt(request: PosterProviderRequest, width: int, height: int) -> str:
        title = _clean(request.overlay_title) or "펫 페스티벌"
        lines = [f'- Title: "{title}" — the largest text, bold modern Korean sans-serif', '- Small caption: "PET FESTIVAL"']
        if _clean(request.overlay_subtitle):
            lines.append(f'- Short subtitle: "{_clean(request.overlay_subtitle)[:40]}"')
        if _clean(request.overlay_date):
            lines.append(f'- Date: "{_clean(request.overlay_date)}"')
        if _clean(request.overlay_location):
            lines.append(f'- Place: "{_clean(request.overlay_location)}"')
        mood = ", ".join(x for x in [_clean(request.tone), _clean(request.overlay_subtitle)] if x)
        colors = ", ".join(c for c in [request.primary_color, request.secondary_color] if c)
        parts = [
            f"Design a complete, print-quality event poster, aspect ratio {_nearest_ratio(width, height)}, for a Korean pet festival.",
            "Render exactly this text, spelled exactly as given, crisp and legible, and no other text:",
            *lines,
            f"Organizer's mood and theme (in Korean, follow it): {mood}." if mood else "",
            _PETS_ONLY,
            _STYLE,
            f"Color palette inspired by {colors}." if colors else "",
            "Professional layout with clear typographic hierarchy, generous margins, text never overlapping the pets' faces.",
            "No watermark, no logos, no extra words, no QR codes.",
        ]
        return "\n".join(p for p in parts if p)

    # ───────── 2) 대체 경로: 배경만 그리고 Pillow 로 글자 ─────────

    def _model_label(self) -> str:
        return f"gemini:{self._gemini_model}+pillow"

    def _background_prompt(self, request: PosterProviderRequest, template: str = "band") -> str:
        # Gemini 는 한국어 지시도 이해해서 번역하지 않고 그대로 넘긴다
        mood = ", ".join(x for x in [_clean(request.tone), _clean(request.overlay_subtitle)] if x)
        colors = ", ".join(c for c in [request.primary_color, request.secondary_color] if c)
        parts = [
            "Premium poster artwork for a Korean pet festival.",
            f"Theme and mood from the organizer (Korean): {mood}." if mood else "Theme: pets enjoying a sunny outdoor festival.",
            _PETS_ONLY,
            _STYLE,
            f"Color palette inspired by {colors}." if colors else "",
            self._space_hint(template),
            "No text, no letters, no words, no logos, no watermark.",
        ]
        return " ".join(p for p in parts if p)[:1500]

    def _fetch_background(
        self, request: PosterProviderRequest, width: int, height: int, template: str = "band"
    ) -> Image.Image:
        prompt = self._background_prompt(request, template)
        if self._api_key:
            # 가끔 이미지 없이 글만 답하는 경우가 있어서 한 번 더 시도한다 (대체 경로에서는 한 번만)
            for attempt in range(1, self._background_attempts + 1):
                try:
                    image = self._fetch_gemini(
                        self._gemini_model, prompt, _nearest_ratio(width, height),
                        timeout=40.0 if self._background_attempts > 1 else 15.0,
                    )
                    return CloudflarePosterImageProvider._cover(image, width, height)
                except Exception as exc:  # noqa: BLE001
                    logger.warning("Gemini image failed (attempt %s): %s", attempt, exc)
        else:
            logger.warning("Gemini api key missing, using free fallback")
        return super()._fetch_background(request, width, height, template)

    # ───────── 공통 호출 ─────────

    def _fetch_gemini(
        self, model: str, prompt: str, aspect_ratio: str, *, image_size: str | None = None, timeout: float = 40.0
    ) -> Image.Image:
        image_config = {"aspectRatio": aspect_ratio}
        if image_size:
            image_config["imageSize"] = image_size
        body = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": image_config},
        }
        with httpx.Client(timeout=min(self._timeout, timeout), transport=self._transport) as client:
            resp = client.post(
                _GEMINI_URL.format(model=model),
                headers={"x-goog-api-key": self._api_key},
                json=body,
            )
        resp.raise_for_status()
        data = resp.json()
        blocked = (data.get("promptFeedback") or {}).get("blockReason")
        if blocked:
            raise RuntimeError(f"blocked: {blocked}")
        for candidate in data.get("candidates") or []:
            for part in (candidate.get("content") or {}).get("parts") or []:
                inline = part.get("inlineData") or part.get("inline_data") or {}
                if inline.get("data"):
                    return Image.open(io.BytesIO(base64.b64decode(inline["data"]))).convert("RGB")
        reason = ((data.get("candidates") or [{}])[0]).get("finishReason", "no image")
        raise RuntimeError(f"no image in response: {reason}")
