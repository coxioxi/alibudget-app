package com.coxioxiInc.Budget.services;

import com.coxioxiInc.Budget.dtos.SaveIncomeRequest;
import com.coxioxiInc.Budget.model.Income;
import com.coxioxiInc.Budget.repositories.IncomeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class IncomeService {

    @Autowired
    IncomeRepository repository;

    public Income createIncome(UUID userId, SaveIncomeRequest request) {
        Optional<Income> existingIncome = repository.findBySourceAndUserId(request.getSource(), userId);

        if(existingIncome.isPresent())
            return existingIncome.get();

        Income income = new Income();

        income.setUserId(userId);
        income.setSource(request.getSource());
        income.setAmount(request.getAmount());
        income.setDate(request.getDate());
        income.setFrequency(request.getFrequency());

        return repository.save(income);
    }

    public Income updateIncome(UUID incomeId, UUID userId, SaveIncomeRequest request) {
        Optional<Income> existingIncome = repository.findBySourceAndAmountAndDateAndFrequencyAndUserId(
                request.getSource(),
                request.getAmount(),
                request.getDate(),
                request.getFrequency(),
                userId
        );

        if(existingIncome.isPresent())
            return existingIncome.get();

        Income income = repository.findByIdAndUserId(incomeId, userId).orElseThrow(() -> new RuntimeException("Income not found"));

        income.setSource(request.getSource());
        income.setAmount(request.getAmount());
        income.setDate(request.getDate());
        income.setFrequency(request.getFrequency());

        return repository.save(income);
    }

    public List<Income> getAllIncome(UUID userId) {
        return repository.findAllByUserId(userId);
    }

    public Income getIncome(String source, UUID userId) {
        return repository.findBySourceAndUserId(source, userId).orElseThrow(() -> new RuntimeException("Income not found"));
    }

    @Transactional
    public void deleteIncome(UUID incomeId, UUID userId) {
        repository.deleteByIdAndUserId(incomeId, userId).orElseThrow(() -> new RuntimeException("Income not found"));
    }
}
