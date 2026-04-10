package com.restaurant.menu.web;

import com.restaurant.menu.dto.MenuItemDto;
import com.restaurant.menu.service.MenuCatalogService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

import java.util.List;

@RestController
@RequestMapping("/api/menu")
@RequiredArgsConstructor
public class MenuController {

    private final MenuCatalogService menuCatalogService;

    @GetMapping
    public List<MenuItemDto> list() {
        return menuCatalogService.all();
    }
}
