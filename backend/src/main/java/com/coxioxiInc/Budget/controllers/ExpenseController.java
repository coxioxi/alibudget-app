package com.coxioxiInc.Budget.controllers;

import com.coxioxiInc.Budget.dtos.SaveExpenseRequest;
import com.coxioxiInc.Budget.model.Expense;
import com.coxioxiInc.Budget.services.ExpenseService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/expense")
public class ExpenseController {

    @Autowired
    private ExpenseService service;

    @PostMapping
    public Expense createExpense(@RequestBody SaveExpenseRequest request, Authentication authentication){
        UUID userId = UUID.fromString(authentication.getName());

        return service.createExpense(userId, request);
    }

    @PatchMapping("/{expenseId}")
    public Expense updateExpense(@RequestBody SaveExpenseRequest request, @PathVariable UUID expenseId, @RequestParam(required = false) LocalDate today, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.updateExpense(expenseId, userId, request, resolveToday(today));
    }

    @PostMapping("/{expenseId}/next-cycle")
    public Expense moveToNextCycle(@PathVariable UUID expenseId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.moveToNextCycle(expenseId, userId);
    }

    @GetMapping
    public List<Expense> getAllExpenses(@RequestParam(required = false) LocalDate today, Authentication authentication){
        UUID userId = UUID.fromString(authentication.getName());

        return service.getAllExpenses(userId, resolveToday(today));
    }

    @GetMapping("/{categoryId}")
    public List<Expense> getExpenseByCategory(@PathVariable UUID categoryId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.getExpenseByCategory(userId, categoryId);
    }

    @GetMapping("/total/range")
    public BigDecimal getExpenseAmountInTimeWindow(@RequestParam LocalDate startDate, @RequestParam LocalDate endDate, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.getExpenseInTimeWindow(startDate, endDate, userId);
    }

    @GetMapping("/total")
    public BigDecimal getTotalExpenseAmount(Authentication authentication){
        UUID userId = UUID.fromString(authentication.getName());

        return service.getTotalExpenseAmount(userId);
    }

    /**
     * "Today" for recurring expenses is the user's local calendar date, which
     * the frontend sends as ?today=YYYY-MM-DD. The server's date can differ by
     * a day across time zones, so only that much difference is accepted;
     * anything else (or no value) falls back to the server's date.
     */
    private static LocalDate resolveToday(LocalDate clientToday) {
        LocalDate serverToday = LocalDate.now();

        if (clientToday == null
                || clientToday.isBefore(serverToday.minusDays(1))
                || clientToday.isAfter(serverToday.plusDays(1))) {
            return serverToday;
        }

        return clientToday;
    }

    @DeleteMapping("/{expenseId}")
    public void deleteExpense(@PathVariable UUID expenseId, Authentication authentication){
        UUID userId = UUID.fromString(authentication.getName());

        service.deleteExpense(expenseId, userId);
    }
}
