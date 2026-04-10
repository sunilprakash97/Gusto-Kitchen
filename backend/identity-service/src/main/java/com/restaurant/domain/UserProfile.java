package com.restaurant.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(schema = "identity", name = "user_profiles")
@Getter
@Setter
@NoArgsConstructor
public class UserProfile {

    @Id
    @Column(length = 320)
    private String email;

    @Column(length = 200)
    private String displayName;

    @Column(length = 64)
    private String phone;

    @Column(name = "default_address_line1", length = 200)
    private String defaultAddressLine1;

    @Column(name = "default_address_line2", length = 200)
    private String defaultAddressLine2;

    @Column(name = "default_city", length = 120)
    private String defaultCity;

    @Column(name = "default_region", length = 120)
    private String defaultRegion;

    @Column(name = "default_postal_code", length = 32)
    private String defaultPostalCode;

    @Column(name = "default_country", length = 120)
    private String defaultCountry;

    @Column(name = "password_hash", length = 120)
    private String passwordHash;

    @Column(length = 32)
    private String role;
}
