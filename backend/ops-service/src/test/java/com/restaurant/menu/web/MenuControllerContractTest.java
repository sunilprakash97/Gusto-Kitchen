package com.restaurant.menu.web;

import com.restaurant.menu.dto.MenuItemDto;
import com.restaurant.security.InternalJwtService;
import com.restaurant.menu.service.MenuCatalogService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(MenuController.class)
class MenuControllerContractTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private MenuCatalogService menuCatalogService;

    @MockBean
    private InternalJwtService internalJwtService;

    @Test
    void menuListContract() throws Exception {
        when(menuCatalogService.all())
                .thenReturn(List.of(new MenuItemDto(
                        1L,
                        "Margherita",
                        "Classic pie",
                        "MAIN",
                        12.50,
                        List.of("LUNCH"),
                        false)));

        mockMvc.perform(get("/api/menu"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].name").value("Margherita"))
                .andExpect(jsonPath("$[0].price").value(12.50));
    }
}
