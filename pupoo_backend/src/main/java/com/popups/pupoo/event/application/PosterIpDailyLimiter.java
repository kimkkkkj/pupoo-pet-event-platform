package com.popups.pupoo.event.application;

import com.popups.pupoo.common.exception.BusinessException;
import com.popups.pupoo.common.exception.ErrorCode;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * AI 포스터: IP 하나가 하루(한국 시간 자정 기준)에 만들 수 있는 장수 (인메모리, 서버 1대 기준).
 * 사이트 전체 하루 장수는 AI 서버(PUPOO_AI_POSTER_DAILY_LIMIT)가 따로 막는다. 0 이면 끈다.
 * 실제 IP 는 server.forward-headers-strategy=framework 로 Caddy 가 넘긴 X-Forwarded-For 에서 온다.
 */
@Component
public class PosterIpDailyLimiter {

    private static final ZoneId KST = ZoneId.of("Asia/Seoul");

    private final int limit;
    private final Clock clock;
    private final Map<String, Integer> counts = new ConcurrentHashMap<>();
    private volatile LocalDate day;

    @Autowired
    public PosterIpDailyLimiter(@Value("${ai.poster.daily-limit-per-ip:2}") int limit) {
        this(limit, Clock.system(KST));
    }

    PosterIpDailyLimiter(int limit, Clock clock) {
        this.limit = limit;
        this.clock = clock;
    }

    /** 한 장 예약. 오늘 다 썼으면 예약하지 않고 AI_POSTER_DAILY_LIMIT(429) */
    public void reserve(String ip) {
        if (limit <= 0) return;
        rollOver();
        boolean[] ok = {false};
        counts.compute(ip, (k, used) -> {
            int n = used == null ? 0 : used;
            if (n >= limit) return n;
            ok[0] = true;
            return n + 1;
        });
        if (!ok[0]) {
            throw new BusinessException(ErrorCode.AI_POSTER_DAILY_LIMIT,
                    "AI 포스터는 하루에 %d장까지 만들 수 있어요. 내일 다시 시도해 주세요.".formatted(limit));
        }
    }

    /** 만들지 못했으면 예약한 한 장을 돌려준다 */
    public void release(String ip) {
        if (limit <= 0) return;
        counts.computeIfPresent(ip, (k, used) -> used <= 1 ? null : used - 1);
    }

    private void rollOver() {
        LocalDate today = LocalDate.now(clock);
        if (!today.equals(day)) {
            synchronized (this) {
                if (!today.equals(day)) {
                    counts.clear();
                    day = today;
                }
            }
        }
    }
}
