package com.coxioxiInc.Budget.dtos;

import com.coxioxiInc.Budget.enums.ExpenseFrequency;
import com.coxioxiInc.Budget.enums.ExpenseType;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public class SaveExpenseRequest {
    private UUID userid;
    private UUID categoryId;
    private UUID creditCardId;
    private LocalDate date;
    private LocalDate dueDate;
    private LocalDate paidDate;
    private BigDecimal amount;
    private ExpenseType expenseType;
    private String description;
    private ExpenseFrequency frequency;

    public void setUserid(UUID userid) {
        this.userid = userid;
    }

    public void setCategoryId(String categoryId) {
        this.categoryId = UUID.fromString(categoryId);
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public void setPaidDate(LocalDate paidDate) {
        this.paidDate = paidDate;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setExpenseType(ExpenseType expenseType){this.expenseType = expenseType;}

    public void setCategoryId(UUID categoryId) {
        this.categoryId = categoryId;
    }

    public void setFrequency(ExpenseFrequency frequency) {
        this.frequency = frequency;
    }

    public void setCreditCardId(UUID creditCardId) {
        this.creditCardId = creditCardId;
    }

    public UUID getCreditCardId() {
        return creditCardId;
    }

    public ExpenseFrequency getFrequency() {
        return frequency;
    }

    public ExpenseType getExpenseType() {
        return expenseType;
    }

    public UUID getUserid() {
        return userid;
    }

    public UUID getCategoryId() {
        return categoryId;
    }

    public LocalDate getDate() {
        return date;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public LocalDate getPaidDate() {
        return paidDate;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getDescription() {
        return description;
    }
}
