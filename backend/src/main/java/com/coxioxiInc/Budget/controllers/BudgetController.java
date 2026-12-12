package com.coxioxiInc.Budget.controllers;

import com.coxioxiInc.Budget.dtos.SaveBudgetRequest;
import com.coxioxiInc.Budget.dtos.UpdateBudgetRequest;
import com.coxioxiInc.Budget.model.Budget;
import com.coxioxiInc.Budget.services.BudgetService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/budget")
public class BudgetController {

    @Autowired
    private BudgetService budgetService;

    @PutMapping
    public Budget createBudget(@RequestBody SaveBudgetRequest request, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return budgetService.createBudget(userId, request);
    }

    // Returns the user's general budget, creating it the first time.
    @PostMapping("/general")
    public Budget createGeneralBudget(Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return budgetService.getOrCreateGeneralBudget(userId);
    }

    @PatchMapping("/{budgetId}")
    public Budget updateBudget(@PathVariable UUID budgetId, @RequestBody UpdateBudgetRequest request, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return budgetService.updateBudget(userId, budgetId, request);
    }

    @GetMapping
    public List<Budget> getBudgets(Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return budgetService.getAllBudgets(userId);
    }

    @GetMapping("/{budgetId}")
    public Budget getBudget(@PathVariable UUID budgetId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return budgetService.getUserBudget(budgetId, userId);
    }
}
