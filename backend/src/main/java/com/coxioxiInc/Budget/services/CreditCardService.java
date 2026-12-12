package com.coxioxiInc.Budget.services;

import com.coxioxiInc.Budget.dtos.SaveCategoryOrderRequest;
import com.coxioxiInc.Budget.dtos.SaveCreditCardRequest;
import com.coxioxiInc.Budget.model.Category;
import com.coxioxiInc.Budget.model.CreditCard;
import com.coxioxiInc.Budget.repositories.CategoryRepository;
import com.coxioxiInc.Budget.repositories.CreditCardRepository;
import com.coxioxiInc.Budget.repositories.ExpensesRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CreditCardService {

    @Autowired
    CreditCardRepository creditCardRepository;

    @Autowired
    CategoryRepository categoryRepository;

    @Autowired
    ExpensesRepository expensesRepository;

    public CreditCard createCreditCard (UUID userId, SaveCreditCardRequest request){
        CreditCard creditCard = new CreditCard();

        creditCard.setUserId(userId);
        creditCard.setBankName(request.getBankName());
        creditCard.setLimit(request.getCreditLimit());
        creditCard.setDueDate(request.getDueDate());

        return creditCardRepository.save(creditCard);
    }

    public CreditCard updateCreditCard(UUID userId, SaveCreditCardRequest request){
        CreditCard creditCard = creditCardRepository.findByIdAndUserId(request.getId(), userId).orElseThrow(() -> new RuntimeException("Credit card not found"));

        creditCard.setBankName(request.getBankName());
        creditCard.setLimit(request.getCreditLimit());
        creditCard.setDueDate(request.getDueDate());

        return creditCardRepository.save(creditCard);
    }

    public void updateCategoryOrder(UUID userId, SaveCategoryOrderRequest request){
        Set<UUID> userCategoryIds = categoryRepository.findAllByUserId(userId).stream()
                .map(Category::getId)
                .collect(Collectors.toSet());

        // Validate category orders
        List<UUID> categoryIds = request.getCategoryOrder();
        if (categoryIds == null
                || categoryIds.size() != userCategoryIds.size()
                || new HashSet<>(categoryIds).size() != categoryIds.size()
                || !userCategoryIds.containsAll(categoryIds)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "categoryOrder must list each of your categories exactly once");
        }

        CreditCard creditCard = creditCardRepository.findByIdAndUserId(request.getId(), userId)
                .orElseThrow(() -> new RuntimeException("Credit card not found"));

        creditCard.setCategoryPositions(categoryIds);
        creditCardRepository.save(creditCard);
    }

    public List<CreditCard> getAllCreditCards(UUID userId) {
        return creditCardRepository.findAllByUserId(userId);
    }

    public CreditCard getCreditCard(UUID userId, UUID creditCardId) {
        return creditCardRepository.findByIdAndUserId(creditCardId, userId).orElseThrow(() -> new RuntimeException("Credit card not found"));
    }

    @Transactional
    public void removeCategoryId(UUID userId, UUID categoryId) {
        for (CreditCard card : creditCardRepository.findAllByUserId(userId)) {
            List<UUID> positions = card.getCategoryPositions();

            if (positions != null && positions.contains(categoryId)) {
                card.setCategoryPositions(positions.stream()
                        .filter(id -> !id.equals(categoryId))
                        .toList());
            }
        }
    }

    @Transactional
    public void deleteCreditCard(UUID userId, UUID creditCardId) {
        creditCardRepository.deleteByIdAndUserId(creditCardId, userId);
        expensesRepository.deleteByUserIdAndCreditCardId(userId, creditCardId);
    }
}
