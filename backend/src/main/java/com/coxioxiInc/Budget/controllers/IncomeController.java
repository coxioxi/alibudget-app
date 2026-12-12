package com.coxioxiInc.Budget.controllers;

import com.coxioxiInc.Budget.dtos.SaveIncomeRequest;
import com.coxioxiInc.Budget.model.Income;
import com.coxioxiInc.Budget.services.IncomeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/income")
public class IncomeController {

    @Autowired
    private IncomeService service;

    @PostMapping
    public Income createIncome(@RequestBody SaveIncomeRequest request, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.createIncome(userId, request);
    }

    @PatchMapping("/{incomeId}")
    public Income updateIncome(@RequestBody SaveIncomeRequest request, @PathVariable UUID incomeId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.updateIncome(incomeId, userId, request);
    }

    @GetMapping
    public List<Income> getAllIncome(Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.getAllIncome(userId);
    }

    @GetMapping("/{source}")
    public Income getIncome(@PathVariable String source, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.getIncome(source, userId);
    }

    @DeleteMapping("/{incomeId}")
    public void deleteIncome(@PathVariable UUID incomeId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        service.deleteIncome(incomeId, userId);
    }
}
