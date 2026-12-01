"""Gemini(나노바나나) 포스터 provider.

- 배경 그림: Gemini 이미지 모델(gemini-2.5-flash-image)이 포스터 크기에 가장 가까운 비율로 그린다. 1장 약 $0.04.
- 텍스트: 한글은 모델이 깨뜨리기 쉬워서, 무료 provider 와 같은 Pillow 합성으로 제목/날짜/장소를 얹는다.
Gemini 호출이 실패하면 무료 provider 흐름(Pollinations → 그라데이션 배경)으로 대신한다.
"""

from __future__ import annotations

import base64
import io
import logging

import httpx
from PIL import Image

from pupoo_ai.app.features.poster.dto.provider import PosterProviderRequest
from pupoo_ai.app.features.poster.provider.cloudflare_image_provider import CloudflarePosterImageProvider
from pupoo_ai.app.features.poster.provider.free_image_provider import FreePosterImageProvider

logger = logging.getLogger(__name__)

_GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
# Gemini 가 받는 비율
_RATIOS = {"1:1": 1.0, "3:4": 3 / 4, "4:3": 4 / 3, "2:3": 2 / 3, "3:2": 3 / 2, "4:5": 4 / 5, "5:4": 5 / 4, "9:16": 9 / 16, "16:9": 16 / 9}


def _nearest_ratio(width: int, height: int) -> str:
    target = width / height
    return min(_RATIOS, key=lambda k: abs(_RATIOS[k] - target))


class GeminiPosterImageProvider(FreePosterImageProvider):
    provider_name = "gemini"

    def __init__(
        self,
        *,
        api_key: str,
        gemini_model: str = "gemini-2.5-flash-image",
        timeout_seconds: float = 45.0,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        super().__init__(timeout_seconds=timeout_seconds)
        self._api_key = (api_key or "").strip()
        self._gemini_model = gemini_model
        self._transport = transport   # 테스트용

    def _model_label(self) -> str:
        return f"gemini:{self._gemini_model}+pillow"

    def _fetch_background(
        self, request: PosterProviderRequest, width: int, height: int, template: str = "band"
    ) -> Image.Image:
        prompt = self._background_prompt(request, template)
        if self._api_key:
            # 가끔 이미지 없이 글만 답하는 경우가 있어서 한 번 더 시도한다
            for attempt in (1, 2):
                try:
                    return CloudflarePosterImageProvider._cover(self._fetch_gemini(prompt, _nearest_ratio(width, height)), width, height)
                except Exception as exc:  # noqa: BLE001
                    logger.warning("Gemini image failed (attempt %s): %s", attempt, exc)
        else:
            logger.warning("Gemini api key missing, using free fallback")
        return super()._fetch_background(request, width, height, template)

    def _fetch_gemini(self, prompt: str, aspect_ratio: str) -> Image.Image:
        body = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": aspect_ratio}},
        }
        with httpx.Client(timeout=min(self._timeout, 40.0), transport=self._transport) as client:
            resp = client.post(
                _GEMINI_URL.format(model=self._gemini_model),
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
