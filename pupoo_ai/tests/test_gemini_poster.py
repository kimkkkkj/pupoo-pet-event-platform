import base64
import io
import json
import sys
import unittest
from pathlib import Path

import httpx
from PIL import Image

sys.path.append(str(Path(__file__).resolve().parents[2]))

from pupoo_ai.app.features.poster.dto.provider import PosterProviderRequest  # noqa: E402
from pupoo_ai.app.features.poster.provider.gemini_image_provider import (  # noqa: E402
    GeminiPosterImageProvider,
)


def _png(color=(200, 120, 80), size=(768, 1024)) -> str:
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()


def _request() -> PosterProviderRequest:
    return PosterProviderRequest(
        prompt="poster", size="PORTRAIT_1024", format="jpeg", reference_image_urls=[],
        overlay_title="펫 페스티벌", overlay_subtitle="강아지와 산책", overlay_date="2026.12.24",
        overlay_location="서울숲", tone="따뜻한", primary_color=None, secondary_color=None,
    )


class GeminiPosterProviderTest(unittest.TestCase):
    def _provider(self, handler, key="g-test"):
        p = GeminiPosterImageProvider(api_key=key, transport=httpx.MockTransport(handler))
        p._translate_to_english = lambda text: "warm dogs walking"   # 번역(Bedrock) 호출은 막는다
        return p

    def test_sends_portrait_image_request_and_composes_poster(self):
        seen = {}

        def handler(request: httpx.Request):
            seen["url"] = str(request.url)
            seen["key"] = request.headers.get("x-goog-api-key")
            seen["body"] = json.loads(request.content)
            return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"inlineData": {"data": _png()}}]}}]})

        result = self._provider(handler).generate_image(_request())

        self.assertIn("gemini-2.5-flash-image:generateContent", seen["url"])
        self.assertEqual(seen["key"], "g-test")
        self.assertEqual(seen["body"]["generationConfig"]["imageConfig"]["aspectRatio"], "3:4")   # 1152x1536
        self.assertEqual(result.provider, "gemini")
        self.assertTrue(result.model.startswith("gemini:"))
        self.assertGreater(len(result.image_bytes), 1000)

    def test_retries_once_then_falls_back_to_gradient(self):
        calls = {"n": 0}

        def handler(request: httpx.Request):
            calls["n"] += 1
            return httpx.Response(200, json={"candidates": [{"finishReason": "NO_IMAGE", "content": {"parts": [{"text": "x"}]}}]})

        provider = self._provider(handler)
        provider._fetch_pollinations = lambda *a, **k: (_ for _ in ()).throw(RuntimeError("offline"))
        result = provider.generate_image(_request())

        self.assertEqual(calls["n"], 2)
        self.assertGreater(len(result.image_bytes), 1000)   # 그라데이션 배경으로 그래도 포스터는 나온다

    def test_without_key_skips_gemini(self):
        def handler(request):
            raise AssertionError("must not call gemini without a key")

        provider = self._provider(handler, key="")
        provider._fetch_pollinations = lambda *a, **k: (_ for _ in ()).throw(RuntimeError("offline"))
        provider.generate_image(_request())


if __name__ == "__main__":
    unittest.main()
