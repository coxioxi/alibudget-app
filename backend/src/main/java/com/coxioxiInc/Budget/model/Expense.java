package com.coxioxiInc.Budget.model;

import com.coxioxiInc.Budget.enums.ExpenseFrequency;
import com.coxioxiInc.Budget.enums.ExpenseFrequencyConverter;
import com.coxioxiInc.Budget.enums.ExpenseType;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name="expenses")
public class Expense {
    @Id
    @GeneratedValue
    private UUID id;

    @Column(name = "userId", nullable = false)
    private UUID userId;

    private UUID creditCardId;

    @ManyToOne
    @JoinColumn(name = "categoryId", nullable = false)
    private Category category;

    private LocalDate date;
    private LocalDate dueDate;
    private LocalDate paidDate;

    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    private ExpenseType expenseType;

    private String description;

    @Convert(converter = ExpenseFrequencyConverter.class)
    private ExpenseFrequency frequency;

    // First due date of the recurring schedule. Due dates are counted from
    // it, so monthly ones don't drift when a month is shorter than the day.
    private LocalDate recurrenceStartDate;

    public UUID getId() {return id;}

    public UUID getUserId() {
        return userId;
    }

    public Category getCategory() {
        return category;
    }

    public LocalDate getDate() {
        return date;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getDescription() {
        return description;
    }

    public ExpenseType getExpenseType(){return expenseType;}

    public LocalDate getPaidDate() {
        return paidDate;
    }

    public ExpenseFrequency getFrequency() {
        return frequency;
    }

    public LocalDate getRecurrenceStartDate() {
        return recurrenceStartDate;
    }

    public UUID getCreditCardId() {
        return creditCardId;
    }

    public void setCreditCardId(UUID creditCardId) {
        this.creditCardId = creditCardId;
    }

    public void setFrequency(ExpenseFrequency frequency) {
        this.frequency = frequency;
    }

    public void setRecurrenceStartDate(LocalDate recurrenceStartDate) {
        this.recurrenceStartDate = recurrenceStartDate;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public void setExpenseType(ExpenseType expenseType){this.expenseType = expenseType;}

    public void setDescription(String description) {
        this.description = description;
    }

    public void setPaidDate(LocalDate paidDate) {
        this.paidDate = paidDate;
    }
}
