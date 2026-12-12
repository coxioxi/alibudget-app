package com.coxioxiInc.Budget.dtos;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public class SaveCreditCardRequest {
    private UUID id;
    private UUID userId;
    private String bankName;
    private BigDecimal creditLimit;
    private LocalDate dueDate;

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

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public void setBankName(String bankName) {
        this.bankName = bankName;
    }

    public void setCreditLimit(BigDecimal creditLimit) {
        this.creditLimit = creditLimit;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }
}
