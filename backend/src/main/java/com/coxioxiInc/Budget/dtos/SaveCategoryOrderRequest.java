package com.coxioxiInc.Budget.dtos;

import java.util.List;
import java.util.UUID;

public class SaveCategoryOrderRequest {
    private UUID id;
    private List<UUID> categoryOrder;

    public UUID getId() {
        return id;
    }

    public List<UUID> getCategoryOrder() {
        return categoryOrder;
    }
}
