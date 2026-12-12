package com.coxioxiInc.Budget.dtos;

import com.coxioxiInc.Budget.enums.BudgetPeriod;
import com.coxioxiInc.Budget.model.Category;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class SaveBudgetRequest {
    private UUID userId;
    private Category category;
    private BigDecimal amountLimit;
    private String name;
    private BudgetPeriod period;
    private LocalDate startDate;
    private boolean active;

    public SaveBudgetRequest(Category category, BigDecimal amountLimit, String name, BudgetPeriod period, LocalDate startDate, boolean active) {
        this.category = category;
        this.amountLimit = amountLimit;
        this.name = name;
        this.period = period;
        this.startDate = startDate;
        this.active = active;
    }

    public UUID getUserId() {return userId;}

    public void setUserId(UUID userId) {this.userId = userId;}

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public BigDecimal getAmountLimit() {
        return amountLimit;
    }

    public void setAmountLimit(BigDecimal amountLimit) {
        this.amountLimit = amountLimit;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public BudgetPeriod getPeriod() {
        return period;
    }

    public void setPeriod(BudgetPeriod period) {
        this.period = period;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
