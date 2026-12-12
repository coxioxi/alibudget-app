package com.coxioxiInc.Budget.controllers;

import com.coxioxiInc.Budget.dtos.ReorderCategoriesRequest;
import com.coxioxiInc.Budget.dtos.SaveCategoryRequest;
import com.coxioxiInc.Budget.model.Category;
import com.coxioxiInc.Budget.services.CategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/category")
public class CategoryController {

    @Autowired
    private CategoryService service;

    @PostMapping
    public Category createCategory(@RequestBody SaveCategoryRequest request, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.createUserCategory(userId, request);
    }

    @PatchMapping("/{categoryId}")
    public Category updateCategory(@RequestBody SaveCategoryRequest request, @PathVariable UUID categoryId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.updateCategory(categoryId, userId, request);
    }

    @GetMapping
    public List<Category> getAllCategories(Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.getAllCategories(userId);
    }

    @PutMapping("/order")
    public List<Category> reorderCategories(@RequestBody ReorderCategoriesRequest request, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.reorderCategories(userId, request.getCategoryIds(), request.isFixed());
    }

    @GetMapping("/{name}")
    public Category getCategory(@PathVariable String name, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        return service.getCategory(name, userId);
    }

    @DeleteMapping("/{categoryId}")
    public void deleteCategory(@PathVariable UUID categoryId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());

        service.deleteCategory(categoryId, userId);
    }
}

