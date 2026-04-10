package com.restaurant.menu.web;

import com.restaurant.menu.dto.ChefSpecialPatchRequest;
import com.restaurant.menu.dto.MenuItemCreateRequest;
import com.restaurant.menu.dto.MenuItemDto;
import com.restaurant.menu.dto.MenuItemUpdateRequest;
import com.restaurant.menu.service.MenuStaffAuthService;
import com.restaurant.menu.service.MenuCatalogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

import java.util.List;

@Validated
@RestController
@RequestMapping("/api/staff/menu")
@RequiredArgsConstructor
public class StaffMenuController {

    private final MenuCatalogService menuCatalogService;
    private final MenuStaffAuthService staffAuthService;

    @GetMapping
    public List<MenuItemDto> list(@RequestParam @NotBlank String email) {
        staffAuthService.assertStaffEmail(email);
        return menuCatalogService.all();
    }

    @PostMapping
    public MenuItemDto create(
            @RequestParam @NotBlank String email, @Valid @RequestBody MenuItemCreateRequest body) {
        staffAuthService.assertStaffEmail(email);
        return menuCatalogService.create(body);
    }

    @PutMapping("/{id}")
    public MenuItemDto update(
            @RequestParam @NotBlank String email,
            @PathVariable long id,
            @Valid @RequestBody MenuItemUpdateRequest body) {
        staffAuthService.assertStaffEmail(email);
        return menuCatalogService.update(id, body);
    }

    @PatchMapping("/{id}/chef-special")
    public MenuItemDto patchChefSpecial(
            @RequestParam @NotBlank String email,
            @PathVariable long id,
            @Valid @RequestBody ChefSpecialPatchRequest body) {
        staffAuthService.assertStaffEmail(email);
        return menuCatalogService.patchChefSpecial(id, body);
    }

    @DeleteMapping("/{id}")
    public void delete(@RequestParam @NotBlank String email, @PathVariable long id) {
        staffAuthService.assertStaffEmail(email);
        menuCatalogService.delete(id);
    }
}
