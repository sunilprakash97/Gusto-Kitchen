package com.restaurant.menu.repository;

import com.restaurant.menu.domain.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {

    Optional<MenuItem> findFirstByOrderByIdDesc();

    long countByChefSpecial(boolean chefSpecial);
}
