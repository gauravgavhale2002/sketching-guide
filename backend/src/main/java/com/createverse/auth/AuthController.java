package com.createverse.auth;

import com.createverse.user.UserAccount;
import com.createverse.user.UserAccountRepository;
import com.createverse.user.UserProfile;
import com.createverse.user.UserProfileRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final UserAccountRepository users;
    private final UserProfileRepository profiles;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(UserAccountRepository users, UserProfileRepository profiles,
                          PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.users = users;
        this.profiles = profiles;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        validatePasswordLength(request.password());
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) {
            throw new DuplicateEmailException();
        }
        UserAccount account = users.save(new UserAccount(email, passwordEncoder.encode(request.password())));
        profiles.save(new UserProfile(account, request.displayName().trim(),
                request.countryCode().toUpperCase(Locale.ROOT)));
        return new AuthResponse(jwtService.issue(account), account.getId(), email,
                request.displayName().trim());
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        validatePasswordLength(request.password());
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        UserAccount account = users.findByEmail(email)
                .filter(user -> passwordEncoder.matches(request.password(), user.getPasswordHash()))
                .orElseThrow(InvalidCredentialsException::new);
        var profile = profiles.findById(account.getId())
                .orElseThrow(() -> new IllegalStateException("Account profile is unavailable"));
        return new AuthResponse(jwtService.issue(account), account.getId(), email,
                profile.getDisplayName());
    }

    private void validatePasswordLength(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Password must be no more than 72 UTF-8 bytes");
        }
    }

    public record RegisterRequest(
            @NotBlank @Email @Size(max = 320) String email,
            @NotBlank @Size(min = 12, max = 72) String password,
            @NotBlank @Size(min = 1, max = 80) String displayName,
            @NotBlank @Pattern(regexp = "^[a-zA-Z]{2}$") String countryCode,
            @AssertTrue boolean independentAccountConfirmed) {
    }

    public record LoginRequest(@NotBlank @Email @Size(max = 320) String email, @NotBlank String password) {
    }

    public record AuthResponse(String accessToken, java.util.UUID userId, String email, String displayName) {
    }
}
