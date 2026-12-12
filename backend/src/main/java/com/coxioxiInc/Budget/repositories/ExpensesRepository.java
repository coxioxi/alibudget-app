package com.coxioxiInc.Budget.repositories;

import com.coxioxiInc.Budget.model.Category;
import com.coxioxiInc.Budget.model.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ExpensesRepository extends JpaRepository<Expense, UUID> {
    Optional<Expense> deleteByIdAndUserId(UUID expenseId, UUID userId);

    Optional<Expense> findByIdAndUserId(UUID expenseId, UUID userId);

    List<Expense> findAllByUserId(UUID userId);

    List<Expense> findByCategoryIdAndUserId(UUID category, UUID userId);

    @Query("""
    SELECT COALESCE(SUM(e.amount), 0)
    FROM Expense e
    WHERE e.userId = :userId
    """)
    BigDecimal sumTotalExpenseAmounts(
            @Param("userId") UUID userId
    );

    @Query("""
    SELECT COALESCE(SUM(e.amount), 0)
    FROM Expense e
    WHERE e.date BETWEEN :startDate AND :endDate
    AND e.userId = :userId
    """)
    BigDecimal sumAmountsByDateRangeAndUserId(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("userId") UUID userId
    );

    void deleteByUserIdAndCreditCardId(UUID userId, UUID creditCardId);
}
