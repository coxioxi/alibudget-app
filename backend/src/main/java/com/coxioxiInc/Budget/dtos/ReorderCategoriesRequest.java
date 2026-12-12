package com.coxioxiInc.Budget.dtos;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;
import java.util.UUID;

public class ReorderCategoriesRequest {
    // Every one of the user's category ids, in the new display order.
    private List<UUID> categoryIds;

    @JsonProperty("isFixed")
    private boolean isFixed;

    public List<UUID> getCategoryIds() {
        return categoryIds;
    }

    public boolean isFixed() {
        return isFixed;
    }

    public void setFixed(boolean fixed) {
        isFixed = fixed;
    }

    public void setCategoryIds(List<UUID> categoryIds) {
        this.categoryIds = categoryIds;
    }
}
