package com.restaurant.menu.config;

import com.restaurant.menu.domain.MenuItem;
import com.restaurant.menu.repository.MenuItemRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class MenuDataLoader implements CommandLineRunner {

    
    public static final int SEED_MENU_ITEM_COUNT = 50;

    private static final String[] MEAL_MENUS = {"BREAKFAST", "BRUNCH_LUNCH", "EVENING", "DINNER"};

    private static final String[] CATEGORIES = {
        "Morning Favorites",
        "Fresh Bakery",
        "Starters & Small Plates",
        "Salads & Greens",
        "Handcrafted Pasta",
        "From the Grill",
        "Ocean Catch",
        "Sides & Shareables",
        "Handhelds & Bowls",
        "Sweet Finish"
    };

    private static final String[][] DISHES = {
        {"Sunrise Omelette", "Steel-Cut Oats Bowl", "Greek Yogurt Parfait", "Maple French Toast", "Breakfast Burrito"},
        {"Butter Croissant", "Sourdough Loaf", "Morning Muffin", "Almond Danish", "Cinnamon Morning Bun"},
        {"Whipped Ricotta Crostini", "Crispy Calamari", "Charred Shishito", "Tuna Tartare Bites", "Soup du Jour"},
        {"Caesar Salad", "Market Greens", "Caprese Salad", "Grain & Kale Bowl", "Cobb Salad"},
        {"Cacio e Pepe", "Wild Mushroom Tagliatelle", "Lobster Ravioli", "Bolognese Pappardelle", "Pesto Gemelli"},
        {"Ribeye Steak Frites", "Herb-Roasted Chicken", "Lamb Chops", "Pork Tenderloin", "Smoked Brisket Plate"},
        {"Grilled Branzino", "Pan-Seared Salmon", "Mussels Marinara", "Shrimp Scampi", "Fish & Chips"},
        {"Truffle Fries", "Roasted Seasonal Vegetables", "Creamy Polenta", "Mac & Cheese", "Charred Broccoli"},
        {"Smash Burger", "Crispy Chicken Sandwich", "Veggie Grain Bowl", "Pulled Pork Slider Trio", "Steak Tacos"},
        {"Chocolate Olive Oil Cake", "Seasonal Crème Brûlée", "Lemon Tart", "Affogato", "Gelato Trio"}
    };

    private final MenuItemRepository menuItemRepository;

    public MenuDataLoader(MenuItemRepository menuItemRepository) {
        this.menuItemRepository = menuItemRepository;
    }

    @Override
    public void run(String... args) {
        if (menuItemRepository.count() > 0) {
            return;
        }
        List<MenuItem> rows = new ArrayList<>(SEED_MENU_ITEM_COUNT);
        for (int cat = 0; cat < CATEGORIES.length; cat++) {
            for (int i = 0; i < 5; i++) {
                long id = cat * 5L + i + 1L;
                String menu = MEAL_MENUS[(int) ((id - 1) % MEAL_MENUS.length)];
                boolean chef = id == 3L || id == 25L || id == 47L;
                double price = 7.5 + (id % 13) * 2.25;
                String desc = "House recipe — seasonal ingredients where it matters.";
                rows.add(new MenuItem(id, DISHES[cat][i], desc, CATEGORIES[cat], price, List.of(menu), chef));
            }
        }
        menuItemRepository.saveAll(rows);
    }
}
