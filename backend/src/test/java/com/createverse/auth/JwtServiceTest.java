package com.createverse.auth;

import com.createverse.user.UserAccount;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class JwtServiceTest {
    @Test
    void issuedTokenContainsTheAccountId() {
        var service = new JwtService("test-secret-that-is-at-least-32-bytes-long", Duration.ofMinutes(5));
        var account = new UserAccount("creator@example.com", "password-hash");

        assertEquals(account.getId(), service.subject(service.issue(account)));
    }

    @Test
    void rejectsSecretsShorterThanThirtyTwoBytes() {
        assertThrows(IllegalArgumentException.class,
                () -> new JwtService("short", Duration.ofMinutes(5)));
    }
}
