package com.restaurant.menu.domain;

import com.restaurant.menu.dto.MenuItemDto;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Arrays;
import java.util.List;

@Entity
@Table(schema = "menu", name = "menu_items")
@Getter
@Setter
@NoArgsConstructor
public class MenuItem {

    @Id
    private Long id;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 2000)
    private String description;

    @Column(nullable = false, length = 120)
    private String category;

    @Column(nullable = false)
    private double price;

    @Setter(AccessLevel.NONE)
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "meal_periods", columnDefinition = "text[]")
    private String[] mealPeriods = new String[0];

    @Column(name = "chef_special", nullable = false)
    private boolean chefSpecial;

    public MenuItem(Long id, String name, String description, String category, double price) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.category = category;
        this.price = price;
    }

    public MenuItem(
            Long id,
            String name,
            String description,
            String category,
            double price,
            List<String> mealPeriods,
            boolean chefSpecial) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.category = category;
        this.price = price;
        this.mealPeriods = mealPeriods == null ? new String[0] : mealPeriods.toArray(String[]::new);
        this.chefSpecial = chefSpecial;
    }

    public void setMealPeriods(String[] mealPeriods) {
        this.mealPeriods = mealPeriods != null ? mealPeriods : new String[0];
    }

    public MenuItemDto toDto() {
        List<String> periods =
                mealPeriods == null || mealPeriods.length == 0 ? List.of() : List.copyOf(Arrays.asList(mealPeriods));
        return new MenuItemDto(id, name, description, category, price, periods, chefSpecial);
    }
}
