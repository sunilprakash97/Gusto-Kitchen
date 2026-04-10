package com.restaurant.service;

import com.restaurant.dto.OrderLineRequest;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.springframework.http.HttpStatus.BAD_REQUEST;

public final class OrderLineMerge {

    private OrderLineMerge() {}

    public static List<OrderLineRequest> mergeLineItems(List<OrderLineRequest> items) {
        if (items == null || items.isEmpty()) {
            throw new ResponseStatusException(BAD_REQUEST, "Cart is empty");
        }
        Map<Long, LineAcc> map = new LinkedHashMap<>();
        for (OrderLineRequest li : items) {
            LineAcc prev = map.get(li.menuItemId());
            if (prev != null) {
                if (Double.compare(prev.unitPrice(), li.unitPrice()) != 0) {
                    throw new ResponseStatusException(
                            BAD_REQUEST, "The same menu item cannot have different prices in one order");
                }
                int sum;
                try {
                    sum = Math.addExact(prev.quantity(), li.quantity());
                } catch (ArithmeticException e) {
                    throw new ResponseStatusException(BAD_REQUEST, "Merged quantity too large for menu item");
                }
                String name = prev.name();
                if ((name == null || name.isBlank()) && li.name() != null && !li.name().isBlank()) {
                    name = li.name();
                }
                map.put(li.menuItemId(), new LineAcc(li.menuItemId(), name, sum, li.unitPrice()));
            } else {
                map.put(li.menuItemId(), new LineAcc(li.menuItemId(), li.name(), li.quantity(), li.unitPrice()));
            }
        }
        return map.values().stream()
                .map(a -> new OrderLineRequest(a.menuItemId(), a.name(), a.quantity(), a.unitPrice()))
                .toList();
    }

    private record LineAcc(long menuItemId, String name, int quantity, double unitPrice) {}
}
