package com.restaurant.config;

import com.restaurant.domain.UserProfile;
import com.restaurant.domain.UserRole;
import com.restaurant.repository.UserProfileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Order(1)
@Slf4j
@RequiredArgsConstructor
public class IdentityUserSeedRunner implements ApplicationRunner {

    private final UserProfileRepository profileRepository;
    private final BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder();

    @Value("${restaurant.identity.seed-users:false}")
    private boolean seedUsers;

    @Override
    public void run(ApplicationArguments args) {
        if (!seedUsers) {
            return;
        }
        log.warn("restaurant.identity.seed-users=true: deleting all profiles and inserting demo users.");
        profileRepository.deleteAll();

        saveCustomer("customer1@gmail.com", "Customer One", "customer1@gmail.com");
        saveCustomer("customer2@gmail.com", "Customer Two", "customer2@gmail.com");
        saveCustomer("customer3@gmail.com", "Customer Three", "customer3@gmail.com");

        saveStaff("staff1@gustoresto.com", "Staff One", "staff1@gustoresto.com");
        saveStaff("staff2@gustoresto.com", "Staff Two", "staff2@gustoresto.com");

        log.info("Identity seed complete: 3 customers, 2 staff (admin uses console login only).");
    }

    private void saveCustomer(String email, String displayName, String plainPassword) {
        var doc = new UserProfile();
        doc.setEmail(email.toLowerCase());
        doc.setDisplayName(displayName);
        doc.setPasswordHash(bcrypt.encode(plainPassword));
        doc.setRole(UserRole.CUSTOMER.name());
        profileRepository.save(doc);
    }

    private void saveStaff(String email, String displayName, String plainPassword) {
        var staffDoc = new UserProfile();
        staffDoc.setEmail(email.toLowerCase());
        staffDoc.setDisplayName(displayName);
        staffDoc.setPasswordHash(bcrypt.encode(plainPassword));
        staffDoc.setRole(UserRole.STAFF.name());
        profileRepository.save(staffDoc);
    }
}
