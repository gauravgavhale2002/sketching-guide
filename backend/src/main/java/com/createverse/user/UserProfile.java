package com.createverse.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "user_profile")
public class UserProfile {
    @Id
    private UUID userId;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId
    @JoinColumn(name = "user_id")
    private UserAccount user;

    @Column(name = "display_name", nullable = false, length = 80)
    private String displayName;

    @Column(name = "country_code", nullable = false, length = 2)
    private String countryCode;

    @Column(nullable = false, length = 16)
    private String locale = "en";

    @Column(name = "independent_account_confirmed", nullable = false)
    private boolean independentAccountConfirmed;

    protected UserProfile() {
    }

    public UserProfile(UserAccount user, String displayName, String countryCode) {
        this.user = user;
        this.displayName = displayName;
        this.countryCode = countryCode;
        this.independentAccountConfirmed = true;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getCountryCode() {
        return countryCode;
    }
}
