package com.createverse.user;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {
    private final UserAccountRepository users;
    private final UserProfileRepository profiles;

    public UserController(UserAccountRepository users, UserProfileRepository profiles) {
        this.users = users;
        this.profiles = profiles;
    }

    @GetMapping("/me")
    public UserResponse me(Authentication authentication) {
        var userId = (java.util.UUID) authentication.getPrincipal();
        var user = users.findById(userId).orElseThrow();
        var profile = profiles.findById(userId).orElseThrow();
        return new UserResponse(user.getId(), user.getEmail(), profile.getDisplayName(),
                profile.getCountryCode());
    }

    public record UserResponse(java.util.UUID id, String email, String displayName, String countryCode) {
    }
}
