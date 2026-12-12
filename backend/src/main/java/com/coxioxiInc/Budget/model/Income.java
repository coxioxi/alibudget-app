package com.coxioxiInc.Budget.model;

import com.coxioxiInc.Budget.enums.IncomeFrequency;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(
        name="Income",
        uniqueConstraints = {
            @UniqueConstraint(columnNames = {"userId", "source"})
        }
)
public class Income {
    @Id
    @GeneratedValue
    private UUID id;

    @Column(name = "userId", nullable = false)
    private UUID userId;

    private String source;
    private LocalDate date;

    @Enumerated(EnumType.STRING)
    private IncomeFrequency frequency;

    public IncomeFrequency getFrequency() {return frequency;}

    public BigDecimal getAmount() {
        return amount;
    }

    public LocalDate getDate() {
        return date;
    }

    public String getSource() {
        return source;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getId() {return id;}

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public void setFrequency(IncomeFrequency frequency) {this.frequency = frequency;}

    private BigDecimal amount;
}
