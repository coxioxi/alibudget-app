package com.coxioxiInc.Budget.enums;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Stores ExpenseFrequency by name, like @Enumerated(EnumType.STRING), but
 * reads values that are no longer in the enum (such as the removed "ONCE")
 * as no frequency instead of failing to load the expense.
 */
@Converter
public class ExpenseFrequencyConverter implements AttributeConverter<ExpenseFrequency, String> {

    @Override
    public String convertToDatabaseColumn(ExpenseFrequency frequency) {
        return frequency == null ? null : frequency.name();
    }

    @Override
    public ExpenseFrequency convertToEntityAttribute(String value) {
        if (value == null) {
            return null;
        }

        try {
            return ExpenseFrequency.valueOf(value);
        } catch (IllegalArgumentException unknownValue) {
            return null;
        }
    }
}
