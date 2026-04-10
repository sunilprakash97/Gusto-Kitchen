package com.restaurant.service;

import com.restaurant.dto.OrderLineRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class OrderLineMergeTest {

    @Test
    void mergesDuplicateMenuItemsAndKeepsInputOrder() {
        List<OrderLineRequest> merged = OrderLineMerge.mergeLineItems(List.of(
                new OrderLineRequest(1L, "Margherita", 1, 12.50),
                new OrderLineRequest(2L, "Fries", 2, 4.00),
                new OrderLineRequest(1L, "Margherita", 3, 12.50)
        ));

        assertEquals(2, merged.size());
        assertEquals(1L, merged.get(0).menuItemId());
        assertEquals(4, merged.get(0).quantity());
        assertEquals(2L, merged.get(1).menuItemId());
        assertEquals(2, merged.get(1).quantity());
    }

    @Test
    void backfillsBlankNameFromLaterDuplicateLine() {
        List<OrderLineRequest> merged = OrderLineMerge.mergeLineItems(List.of(
                new OrderLineRequest(10L, "", 1, 8.75),
                new OrderLineRequest(10L, "Garlic Bread", 1, 8.75)
        ));

        assertEquals(1, merged.size());
        assertEquals("Garlic Bread", merged.get(0).name());
    }

    @Test
    void throwsBadRequestWhenCartIsEmpty() {
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> OrderLineMerge.mergeLineItems(List.of())
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Cart is empty", ex.getReason());
    }

    @Test
    void throwsBadRequestWhenDuplicateItemHasDifferentPrice() {
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> OrderLineMerge.mergeLineItems(List.of(
                        new OrderLineRequest(7L, "Pasta", 1, 10.00),
                        new OrderLineRequest(7L, "Pasta", 1, 11.00)
                ))
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("The same menu item cannot have different prices in one order", ex.getReason());
    }

    @Test
    void throwsBadRequestWhenMergedQuantityOverflows() {
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> OrderLineMerge.mergeLineItems(List.of(
                        new OrderLineRequest(5L, "Combo", Integer.MAX_VALUE, 19.99),
                        new OrderLineRequest(5L, "Combo", 1, 19.99)
                ))
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Merged quantity too large for menu item", ex.getReason());
    }
}
