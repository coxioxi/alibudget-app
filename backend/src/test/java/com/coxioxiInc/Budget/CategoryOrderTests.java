package com.coxioxiInc.Budget;

import com.coxioxiInc.Budget.dtos.SaveCategoryRequest;
import com.coxioxiInc.Budget.model.Category;
import com.coxioxiInc.Budget.repositories.CategoryRepository;
import com.coxioxiInc.Budget.services.BudgetService;
import com.coxioxiInc.Budget.services.CategoryService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class CategoryOrderTests {

    private static final UUID USER_ID = UUID.randomUUID();

    @Mock
    private CategoryRepository repository;

    // Creating a category also creates its budget.
    @Mock
    private BudgetService budgetService;

    @InjectMocks
    private CategoryService service;

    private static Category category(String name) {
        Category category = new Category();
        ReflectionTestUtils.setField(category, "id", UUID.randomUUID());
        category.setUserId(USER_ID);
        category.setName(name);
        return category;
    }

    private void userHas(Category... categories) {
        when(repository.findAllByUserId(USER_ID)).thenReturn(List.of(categories));
        when(repository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));
    }

    private void assertRejected(List<UUID> categoryIds) {
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.reorderCategories(USER_ID, categoryIds, true));
        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
        verify(repository, never()).saveAll(anyList());
    }

    @Test
    void reorderingTheFixedTabLeavesTheNonFixedOrderAlone() {
        Category food = category("Food");
        Category rent = category("Rent");
        Category fun = category("Fun");
        userHas(food, rent, fun);

        List<Category> ordered = service.reorderCategories(USER_ID, List.of(fun.getId(), food.getId(), rent.getId()), true);

        assertEquals(List.of(fun, food, rent), ordered);
        assertEquals(0, fun.getFixedDisplayOrder());
        assertEquals(1, food.getFixedDisplayOrder());
        assertEquals(2, rent.getFixedDisplayOrder());
        assertNull(fun.getNonFixedDisplayOrder());
        assertNull(food.getNonFixedDisplayOrder());
        assertNull(rent.getNonFixedDisplayOrder());
    }

    @Test
    void reorderingTheNonFixedTabLeavesTheFixedOrderAlone() {
        Category food = category("Food");
        Category rent = category("Rent");
        food.setFixedDisplayOrder(0);
        rent.setFixedDisplayOrder(1);
        userHas(food, rent);

        service.reorderCategories(USER_ID, List.of(rent.getId(), food.getId()), false);

        assertEquals(0, rent.getNonFixedDisplayOrder());
        assertEquals(1, food.getNonFixedDisplayOrder());
        assertEquals(0, food.getFixedDisplayOrder());
        assertEquals(1, rent.getFixedDisplayOrder());
    }

    @Test
    void rejectsCategoriesThatBelongToSomeoneElse() {
        Category food = category("Food");
        Category rent = category("Rent");
        userHas(food, rent);

        assertRejected(List.of(food.getId(), UUID.randomUUID()));
    }

    @Test
    void rejectsMissingDuplicatedOrNoIds() {
        Category food = category("Food");
        Category rent = category("Rent");
        userHas(food, rent);

        assertRejected(List.of(food.getId()));
        assertRejected(List.of(food.getId(), food.getId()));
        assertRejected(null);
    }

    @Test
    void newCategoriesGoToTheEndOfEachTabSeparately() {
        when(repository.findByNameAndUserId(any(), eq(USER_ID))).thenReturn(Optional.empty());
        // Different lengths prove each tab uses its own maximum.
        when(repository.findMaxFixedDisplayOrderByUserId(USER_ID)).thenReturn(4);
        when(repository.findMaxNonFixedDisplayOrderByUserId(USER_ID)).thenReturn(1);
        when(repository.save(any(Category.class))).thenAnswer(invocation -> invocation.getArgument(0));

        SaveCategoryRequest request = new SaveCategoryRequest();
        request.setName("Travel");
        request.setColor("#2563eb");

        Category created = service.createUserCategory(USER_ID, request);

        assertEquals(5, created.getFixedDisplayOrder());
        assertEquals(2, created.getNonFixedDisplayOrder());
    }

    @Test
    void firstCategoryStartsAtZero() {
        when(repository.findByNameAndUserId(any(), eq(USER_ID))).thenReturn(Optional.empty());
        when(repository.findMaxFixedDisplayOrderByUserId(USER_ID)).thenReturn(-1);
        when(repository.findMaxNonFixedDisplayOrderByUserId(USER_ID)).thenReturn(-1);
        when(repository.save(any(Category.class))).thenAnswer(invocation -> invocation.getArgument(0));

        SaveCategoryRequest request = new SaveCategoryRequest();
        request.setName("Undefined");
        request.setColor("#808080");

        Category created = service.createUserCategory(USER_ID, request);

        assertEquals(0, created.getFixedDisplayOrder());
        assertEquals(0, created.getNonFixedDisplayOrder());
    }
}
