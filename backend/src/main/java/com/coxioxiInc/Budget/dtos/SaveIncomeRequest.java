package com.coxioxiInc.Budget.dtos;

import com.coxioxiInc.Budget.enums.IncomeFrequency;

import java.math.BigDecimal;
import java.time.LocalDate;

public class SaveIncomeRequest {
    private String source;
    private BigDecimal amount;
    private IncomeFrequency frequency;
    private LocalDate date;

    public void setSource(String source) {
        this.source = source;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public void setFrequency(IncomeFrequency frequency) {this.frequency = frequency;}

    public IncomeFrequency getFrequency() {return frequency;}

    public String getSource() {
        return source;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public LocalDate getDate() {
        return date;
    }
}
