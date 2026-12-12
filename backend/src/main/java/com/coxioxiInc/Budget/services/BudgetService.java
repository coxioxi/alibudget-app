package com.coxioxiInc.Budget.services;

import com.coxioxiInc.Budget.dtos.SaveBudgetRequest;
import com.coxioxiInc.Budget.dtos.UpdateBudgetRequest;
import com.coxioxiInc.Budget.enums.BudgetPeriod;
import com.coxioxiInc.Budget.model.Budget;
import com.coxioxiInc.Budget.model.Category;
import com.coxioxiInc.Budget.repositories.BudgetRepository;
import com.coxioxiInc.Budget.repositories.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class BudgetService {

    @Autowired
    private BudgetRepository budgetRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    /**
     * Creates a budget for one of the user's own categories. The general
     * budget (no category) is made only by getOrCreateGeneralBudget, so each
     * user has exactly one.
     *
     * @throws ResponseStatusException 400 if no category is given or the
     *         limit, period and start date don't fit together; 404 if the
     *         category isn't the user's.
     */
    public Budget createBudget(UUID userId, SaveBudgetRequest request) {
        validate(request.getAmountLimit(), request.getPeriod(), request.getStartDate());

        if (request.getCategory() == null || request.getCategory().getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A budget needs a category");
        }

        Category category = categoryRepository
                .findByIdAndUserId(request.getCategory().getId(), userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));

        Budget budget = new Budget();
        budget.setUserId(userId);
        budget.setName(request.getName());
        budget.setPeriod(request.getPeriod());
        budget.setStartDate(request.getStartDate());
        budget.setCategory(category);
        budget.setAmountLimit(request.getAmountLimit());
        budget.setActive(request.isActive());

        return budgetRepository.save(budget);
    }

    /**
     * Returns the user's general budget (no category), creating it the first
     * time. Calling it again returns the same budget, so the frontend can call
     * it on every load to make sure it exists.
     */
    @Transactional
    public Budget getOrCreateGeneralBudget(UUID userId) {
        return budgetRepository.findByUserIdAndCategoryIsNull(userId).orElseGet(() -> {
            Budget budget = new Budget();
            budget.setUserId(userId);
            budget.setName("General");

            return budgetRepository.save(budget);
        });
    }

    public Budget updateBudget(UUID userId, UUID budgetId, UpdateBudgetRequest request) {
        validate(request.getAmountLimit(), request.getPeriod(), request.getStartDate());

        Budget budget = budgetRepository.findByIdAndUserId(budgetId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Budget not found"));

        budget.setPeriod(request.getPeriod());
        budget.setStartDate(request.getStartDate());
        budget.setAmountLimit(request.getAmountLimit());
        budget.setActive(request.isActive());

        return budgetRepository.save(budget);
    }

    /** The rules every budget follows, whether it's being created or updated. */
    private static void validate(BigDecimal limit, BudgetPeriod period, LocalDate startDate) {
        if (limit != null && limit.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The limit must be greater than zero, or empty for no limit");
        }

        if ((period == null) != (startDate == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Set the period and start date together, or leave both empty");
        }

        // Progress is measured per period, so a limit needs one.
        if (limit != null && period == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A limit needs a period and start date");
        }
    }

    public Budget getUserBudget(UUID budgetId,UUID userId) {
        return budgetRepository.findByIdAndUserId(budgetId, userId).orElseThrow(() -> new RuntimeException("Budget not found"));
    }

    public List<Budget> getAllBudgets(UUID userId) {
        return budgetRepository.findAllByUserId(userId);
    }

    @Transactional
    public void deleteBudget(UUID categoryId, UUID userId) {
        budgetRepository.deleteByCategoryIdAndUserId(categoryId, userId);
    }
}
