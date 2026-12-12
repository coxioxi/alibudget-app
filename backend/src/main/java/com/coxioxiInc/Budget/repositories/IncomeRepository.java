package com.coxioxiInc.Budget.repositories;

import com.coxioxiInc.Budget.enums.IncomeFrequency;
import com.coxioxiInc.Budget.model.Income;
import org.springframework.data.jpa.repository.JpaRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IncomeRepository extends JpaRepository<Income, UUID> {
    Optional<Income> deleteByIdAndUserId(UUID incomeId, UUID userId);

    Optional<Income> findByIdAndUserId(UUID incomeId, UUID userId);

    Optional<Income> findBySourceAndUserId(String source, UUID userId);

    Optional<Income> findBySourceAndAmountAndDateAndFrequencyAndUserId(String source, BigDecimal amount, LocalDate date, IncomeFrequency frequency, UUID userId);

    List<Income> findAllByUserId(UUID userId);
}
