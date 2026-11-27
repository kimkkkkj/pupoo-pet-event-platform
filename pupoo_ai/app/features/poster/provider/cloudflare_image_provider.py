"""Cloudflare Workers AI 포스터 provider.

- 배경 그림: Cloudflare Workers AI 의 FLUX.1 schnell (무료 한도: 하루 1만 뉴런, 1장 약 60뉴런)
- 텍스트: 무료 provider 와 같은 Pillow 합성으로 한글 제목/날짜/장소를 얹는다.
Cloudflare 호출이 실패하면 Pollinations → 그라데이션 배경 순서로 대신한다.
"""

from __future__ import annotations

import base64
import io
import logging

import httpx
from PIL import Image

from pupoo_ai.app.features.poster.dto.provider import PosterProviderRequest
from pupoo_ai.app.features.poster.provider.free_image_provider import FreePosterImageProvider

logger = logging.getLogger(__name__)

_CF_URL = "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{model}"


class CloudflarePosterImageProvider(FreePosterImageProvider):
    provider_name = "cloudflare"

    def __init__(
        self,
        *,
        account_id: str,
        api_token: str,
        cf_model: str = "@cf/black-forest-labs/flux-1-schnell",
        timeout_seconds: float = 45.0,
    ) -> None:
        super().__init__(timeout_seconds=timeout_seconds)
        self._account_id = (account_id or "").strip()
        self._api_token = (api_token or "").strip()
        self._cf_model = cf_model

    def _model_label(self) -> str:
        return f"cloudflare:{self._cf_model.rsplit('/', 1)[-1]}+pillow"

    def _fetch_background(
        self, request: PosterProviderRequest, width: int, height: int, template: str = "band"
    ) -> Image.Image:
        prompt = self._background_prompt(request, template)
        if self._account_id and self._api_token:
            for attempt in (1, 2):
                try:
                    return self._cover(self._fetch_cloudflare(prompt), width, height)
                except Exception as exc:  # noqa: BLE001
                    logger.warning("Cloudflare image failed (attempt %s): %s", attempt, exc)
        else:
            logger.warning("Cloudflare account id / api token missing, using free fallback")
        # Cloudflare 가 안 되면 무료 provider 흐름(Pollinations → 그라데이션)으로 대신한다.
        return super()._fetch_background(request, width, height, template)

    def _fetch_cloudflare(self, prompt: str) -> Image.Image:
        url = _CF_URL.format(account_id=self._account_id, model=self._cf_model)
        with httpx.Client(timeout=min(self._timeout, 25.0)) as client:
            resp = client.post(
                url,
                headers={"Authorization": f"Bearer {self._api_token}"},
                json={"prompt": prompt, "steps": 6},
            )
        resp.raise_for_status()
        data = resp.json()
        image_b64 = (data.get("result") or {}).get("image")
        if not data.get("success", True) or not image_b64:
            raise RuntimeError(f"no image in response: {str(data.get('errors'))[:200]}")
        return Image.open(io.BytesIO(base64.b64decode(image_b64))).convert("RGB")

    @staticmethod
    def _cover(image: Image.Image, width: int, height: int) -> Image.Image:
        """정사각형으로 나오는 그림을 포스터 비율에 맞게 가운데를 잘라 채운다."""
        src_w, src_h = image.size
        target_ratio = width / height
        if src_w / src_h > target_ratio:
            new_w = int(src_h * target_ratio)
            left = (src_w - new_w) // 2
            image = image.crop((left, 0, left + new_w, src_h))
        else:
            new_h = int(src_w / target_ratio)
            top = (src_h - new_h) // 2
            image = image.crop((0, top, src_w, top + new_h))
        return image.resize((width, height), Image.LANCZOS)
