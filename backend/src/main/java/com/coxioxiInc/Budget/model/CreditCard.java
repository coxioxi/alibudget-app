package com.coxioxiInc.Budget.model;


import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name="CreditCard")
public class CreditCard {
    @Id
    @GeneratedValue
    private UUID id;

    @Column(name = "userId", nullable = false)
    private UUID userId;

    private String bankName;
    private BigDecimal creditLimit;
    private LocalDate dueDate;
    private LocalDate paidDate;
    private List<UUID> categoryPositions;

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getBankName() {
        return bankName;
    }

    public BigDecimal getCreditLimit() {
        return creditLimit;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public LocalDate getPaidDate() {
        return paidDate;
    }

    public List<UUID> getCategoryPositions() {
        return categoryPositions;
    }

    public void setCategoryPositions(List<UUID> categoryPositions) {
        this.categoryPositions = categoryPositions;
    }

    public void setBankName(String bankName) {
        this.bankName = bankName;
    }

    public void setLimit(BigDecimal limit) {
        this.creditLimit = limit;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public void setPaidDate(LocalDate paidDate) {
        this.paidDate = paidDate;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }
}
