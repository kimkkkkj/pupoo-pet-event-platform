package com.popups.pupoo.event.application;

import com.popups.pupoo.common.exception.BusinessException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PosterIpDailyLimiterTest {

    private static Clock at(String instant) {
        return Clock.fixed(Instant.parse(instant), ZoneId.of("Asia/Seoul"));
    }

    @Test
    void twoPerIpPerDay() {
        PosterIpDailyLimiter limiter = new PosterIpDailyLimiter(2, at("2026-12-02T03:00:00Z"));
        limiter.reserve("1.1.1.1");
        limiter.reserve("1.1.1.1");
        assertThatThrownBy(() -> limiter.reserve("1.1.1.1"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("2장");
        assertThatCode(() -> limiter.reserve("2.2.2.2")).doesNotThrowAnyException();
    }

    @Test
    void releaseGivesBackAndNewDayResets() {
        PosterIpDailyLimiter limiter = new PosterIpDailyLimiter(1, at("2026-12-02T03:00:00Z"));
        limiter.reserve("1.1.1.1");
        limiter.release("1.1.1.1");
        limiter.reserve("1.1.1.1");
        assertThatThrownBy(() -> limiter.reserve("1.1.1.1")).isInstanceOf(BusinessException.class);

        PosterIpDailyLimiter tomorrow = new PosterIpDailyLimiter(1, at("2026-12-02T15:00:00Z"));   // 한국 자정
        assertThatCode(() -> tomorrow.reserve("1.1.1.1")).doesNotThrowAnyException();
    }

    @Test
    void zeroMeansOff() {
        PosterIpDailyLimiter limiter = new PosterIpDailyLimiter(0, at("2026-12-02T03:00:00Z"));
        for (int i = 0; i < 10; i++) limiter.reserve("1.1.1.1");
    }
}
