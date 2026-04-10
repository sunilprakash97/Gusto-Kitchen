package com.restaurant.menu.service;

import com.restaurant.menu.domain.MenuItem;
import com.restaurant.menu.dto.ChefSpecialPatchRequest;
import com.restaurant.menu.dto.MenuItemCreateRequest;
import com.restaurant.menu.dto.MenuItemDto;
import com.restaurant.menu.dto.MenuItemUpdateRequest;
import com.restaurant.menu.repository.MenuItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

import java.util.Comparator;
import java.util.List;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;

@Service
@RequiredArgsConstructor
public class MenuCatalogService {

    private static final int MAX_CHEF_SPECIALS = 3;

    private final MenuItemRepository menuItemRepository;

    public List<MenuItemDto> all() {
        return menuItemRepository.findAll().stream()
                .map(MenuItem::toDto)
                .sorted(Comparator.comparing(MenuItemDto::id))
                .toList();
    }

    public MenuItemDto create(MenuItemCreateRequest req) {
        long nextId = menuItemRepository
                .findFirstByOrderByIdDesc()
                .map(MenuItem::getId)
                .map(id -> id + 1)
                .orElse(1L);
        var doc = new MenuItem(nextId, req.name(), req.description(), req.category(), req.price());
        doc.setMealPeriods(new String[0]);
        doc.setChefSpecial(false);
        return menuItemRepository.save(doc).toDto();
    }

    public MenuItemDto update(long id, MenuItemUpdateRequest req) {
        var doc = menuItemRepository
                .findById(id)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Menu item not found"));
        doc.setName(req.name());
        doc.setDescription(req.description());
        doc.setCategory(req.category());
        doc.setPrice(req.price());
        assertChefSpecialSlot(doc, req.chefSpecial());
        doc.setChefSpecial(req.chefSpecial());
        return menuItemRepository.save(doc).toDto();
    }

    public MenuItemDto patchChefSpecial(long id, ChefSpecialPatchRequest req) {
        var doc = menuItemRepository
                .findById(id)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Menu item not found"));
        assertChefSpecialSlot(doc, req.chefSpecial());
        doc.setChefSpecial(req.chefSpecial());
        return menuItemRepository.save(doc).toDto();
    }

    
    private void assertChefSpecialSlot(MenuItem doc, boolean newChefSpecial) {
        if (!newChefSpecial) {
            return;
        }
        if (doc.isChefSpecial()) {
            return;
        }
        long n = menuItemRepository.countByChefSpecial(true);
        if (n >= MAX_CHEF_SPECIALS) {
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    "At most "
                            + MAX_CHEF_SPECIALS
                            + " chef specials are allowed. Turn off another special first.");
        }
    }

    public void delete(long id) {
        if (!menuItemRepository.existsById(id)) {
            throw new ResponseStatusException(NOT_FOUND, "Menu item not found");
        }
        menuItemRepository.deleteById(id);
    }
}
