package com.coxioxiInc.Budget.enums;

import java.time.LocalDate;

/**
 * How often a fixed expense repeats.
 *
 * Kept separate from IncomeFrequency so the two can change independently.
 * The names match the values already stored in the expenses table.
 */
public enum ExpenseFrequency {
    WEEKLY,
    BIWEEKLY,
    MONTHLY;

    /**
     * The n-th due date of a schedule that starts on {@code startDate}
     * (n = 0 is the start date itself).
     *
     * Always counted from the start date rather than from the previous due
     * date, so monthly schedules don't drift: a schedule starting on Jan 31
     * gives Feb 28, then Mar 31, not Mar 28.
     */
    public LocalDate occurrence(LocalDate startDate, long n) {
        return switch (this) {
            case WEEKLY -> startDate.plusWeeks(n);
            case BIWEEKLY -> startDate.plusWeeks(2 * n);
            case MONTHLY -> startDate.plusMonths(n);
        };
    }
}
