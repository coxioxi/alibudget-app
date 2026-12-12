package com.coxioxiInc.Budget.controllers;

import com.coxioxiInc.Budget.dtos.SaveCategoryOrderRequest;
import com.coxioxiInc.Budget.dtos.SaveCreditCardRequest;
import com.coxioxiInc.Budget.model.CreditCard;
import com.coxioxiInc.Budget.services.CreditCardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/creditCard")
public class CreditCardController {

    @Autowired
    CreditCardService service;

    @PostMapping
    public CreditCard createCreditCard(@RequestBody SaveCreditCardRequest request, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.createCreditCard(userId, request);
    }

    @PatchMapping
    public CreditCard updateCreditCard(@RequestBody SaveCreditCardRequest request, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.updateCreditCard(userId, request);
    }

    @PatchMapping("/order")
    public void updateCategoryOrder(@RequestBody SaveCategoryOrderRequest request, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        service.updateCategoryOrder(userId, request);
    }

    @GetMapping
    public List<CreditCard> getAllCreditCards(Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.getAllCreditCards(userId);
    }

    @GetMapping("/{creditCardId}")
    public CreditCard getCreditCard(@PathVariable UUID creditCardId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.getCreditCard(userId, creditCardId);
    }

    @DeleteMapping("/{creditCardId}")
    public void deleteCreditCard(@PathVariable UUID creditCardId, Authentication authentication){
        UUID userId = UUID.fromString(authentication.getName());

        service.deleteCreditCard(userId, creditCardId);
    }
}
