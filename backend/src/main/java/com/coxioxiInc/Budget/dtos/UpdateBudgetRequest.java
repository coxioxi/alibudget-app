package com.coxioxiInc.Budget.dtos;

import com.coxioxiInc.Budget.enums.BudgetPeriod;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * What a user may change on a budget. The category, name and owner are set by
 * the system when the budget is created and can't be edited.
 */
public class UpdateBudgetRequest {
    // Null means no limit.
    private BigDecimal amountLimit;
    // Set together with startDate, or both left empty.
    private BudgetPeriod period;
    private LocalDate startDate;
    private boolean active;

    public BigDecimal getAmountLimit() {
        return amountLimit;
    }

    public void setAmountLimit(BigDecimal amountLimit) {
        this.amountLimit = amountLimit;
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
