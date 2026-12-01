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


IMAGE = {"candidates": [{"content": {"parts": [{"inlineData": {"data": _png()}}]}}]}
NO_IMAGE = {"candidates": [{"finishReason": "NO_IMAGE", "content": {"parts": [{"text": "x"}]}}]}


def _request() -> PosterProviderRequest:
    return PosterProviderRequest(
        prompt="poster", size="PORTRAIT_1024", format="jpeg", reference_image_urls=[],
        overlay_title="윈터 펫페스티벌", overlay_subtitle="강아지와 산책", overlay_date="2026.12.24",
        overlay_location="서울숲", tone="따뜻한 겨울", primary_color="#1F2A44", secondary_color=None,
    )


class GeminiPosterProviderTest(unittest.TestCase):
    def _provider(self, handler, key="g-test", poster_model="gemini-3-pro-image"):
        p = GeminiPosterImageProvider(api_key=key, poster_model=poster_model, transport=httpx.MockTransport(handler))
        p._fetch_pollinations = lambda *a, **k: (_ for _ in ()).throw(RuntimeError("offline"))
        return p

    def test_pro_model_designs_the_whole_poster_with_korean_text(self):
        calls = []

        def handler(request: httpx.Request):
            calls.append((str(request.url), json.loads(request.content), request.headers.get("x-goog-api-key")))
            return httpx.Response(200, json=IMAGE)

        result = self._provider(handler).generate_image(_request())

        self.assertEqual(len(calls), 1)
        url, body, key = calls[0]
        self.assertIn("gemini-3-pro-image:generateContent", url)
        self.assertEqual(key, "g-test")
        self.assertEqual(body["generationConfig"]["imageConfig"], {"aspectRatio": "3:4", "imageSize": "2K"})
        prompt = body["contents"][0]["parts"][0]["text"]
        for text in ["윈터 펫페스티벌", "2026.12.24", "서울숲", "PET FESTIVAL", "따뜻한 겨울"]:
            self.assertIn(text, prompt)
        self.assertEqual(result.model, "gemini:gemini-3-pro-image")
        self.assertEqual((result.width, result.height), (1152, 1536))
        self.assertEqual(result.raw_metadata["compose"], "gemini_full_poster")

    def test_pro_failure_falls_back_to_flash_background_once(self):
        calls = []

        def handler(request: httpx.Request):
            calls.append(str(request.url))
            return httpx.Response(200, json=NO_IMAGE if "3-pro" in str(request.url) else IMAGE)

        result = self._provider(handler).generate_image(_request())

        self.assertEqual(len(calls), 2)
        self.assertIn("gemini-3-pro-image", calls[0])
        self.assertIn("gemini-2.5-flash-image", calls[1])
        self.assertEqual(result.model, "gemini:gemini-2.5-flash-image+pillow")

    def test_everything_failing_still_returns_a_poster(self):
        calls = []

        def handler(request: httpx.Request):
            calls.append(str(request.url))
            return httpx.Response(500, json={"error": "down"})

        result = self._provider(handler).generate_image(_request())

        self.assertEqual(len(calls), 2)   # pro 1번 + 대체 배경 1번 (60초 안에 끝나도록)
        self.assertGreater(len(result.image_bytes), 1000)   # 그라데이션 배경으로라도 나온다

    def test_without_poster_model_uses_background_mode_with_retry(self):
        calls = []

        def handler(request: httpx.Request):
            calls.append(str(request.url))
            return httpx.Response(200, json=NO_IMAGE)

        self._provider(handler, poster_model="").generate_image(_request())
        self.assertEqual(len(calls), 2)
        self.assertTrue(all("gemini-2.5-flash-image" in c for c in calls))

    def test_without_key_skips_gemini(self):
        def handler(request):
            raise AssertionError("must not call gemini without a key")

        self._provider(handler, key="").generate_image(_request())


if __name__ == "__main__":
    unittest.main()
