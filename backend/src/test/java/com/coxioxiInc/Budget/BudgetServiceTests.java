package com.coxioxiInc.Budget;

import com.coxioxiInc.Budget.dtos.SaveBudgetRequest;
import com.coxioxiInc.Budget.dtos.UpdateBudgetRequest;
import com.coxioxiInc.Budget.enums.BudgetPeriod;
import com.coxioxiInc.Budget.model.Budget;
import com.coxioxiInc.Budget.model.Category;
import com.coxioxiInc.Budget.repositories.BudgetRepository;
import com.coxioxiInc.Budget.repositories.CategoryRepository;
import com.coxioxiInc.Budget.services.BudgetService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BudgetServiceTests {

    private static final UUID USER_ID = UUID.randomUUID();
    private static final UUID BUDGET_ID = UUID.randomUUID();

    @Mock
    private BudgetRepository budgetRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private BudgetService service;

    // ---- General budget --------------------------------------------------

    @Test
    void theFirstCallCreatesTheGeneralBudget() {
        when(budgetRepository.findByUserIdAndCategoryIsNull(USER_ID)).thenReturn(Optional.empty());
        when(budgetRepository.save(any(Budget.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Budget general = service.getOrCreateGeneralBudget(USER_ID);

        assertEquals(USER_ID, general.getUserId());
        assertNull(general.getCategory());
        assertNull(general.getAmountLimit());
        assertEquals("General", general.getName());
        verify(budgetRepository).save(any(Budget.class));
    }

    @Test
    void laterCallsReturnTheSameBudgetWithoutCreatingAnother() {
        Budget existing = new Budget();
        existing.setUserId(USER_ID);
        when(budgetRepository.findByUserIdAndCategoryIsNull(USER_ID)).thenReturn(Optional.of(existing));

        assertSame(existing, service.getOrCreateGeneralBudget(USER_ID));
        verify(budgetRepository, never()).save(any());
    }

    // ---- Update ----------------------------------------------------------

    private Budget stored() {
        Budget budget = new Budget();
        budget.setUserId(USER_ID);
        budget.setName("Groceries");
        when(budgetRepository.findByIdAndUserId(eq(BUDGET_ID), eq(USER_ID))).thenReturn(Optional.of(budget));
        when(budgetRepository.save(any(Budget.class))).thenAnswer(invocation -> invocation.getArgument(0));
        return budget;
    }

    private static UpdateBudgetRequest request(String limit, BudgetPeriod period, String startDate) {
        UpdateBudgetRequest request = new UpdateBudgetRequest();
        request.setAmountLimit(limit == null ? null : new BigDecimal(limit));
        request.setPeriod(period);
        request.setStartDate(startDate == null ? null : LocalDate.parse(startDate));
        return request;
    }

    private void assertRejected(UpdateBudgetRequest request, HttpStatus status) {
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.updateBudget(USER_ID, BUDGET_ID, request));
        assertEquals(status, error.getStatusCode());
        verify(budgetRepository, never()).save(any());
    }

    @Test
    void updatesTheLimitPeriodAndStartDateOnly() {
        Budget budget = stored();

        Budget updated = service.updateBudget(USER_ID, BUDGET_ID, request("250.00", BudgetPeriod.MONTHLY, "2026-12-01"));

        assertEquals(new BigDecimal("250.00"), updated.getAmountLimit());
        assertEquals(BudgetPeriod.MONTHLY, updated.getPeriod());
        assertEquals(LocalDate.parse("2026-12-01"), updated.getStartDate());
        // Not editable: unchanged.
        assertEquals("Groceries", budget.getName());
        assertEquals(USER_ID, budget.getUserId());
    }

    @Test
    void anEmptyLimitMeansNoLimit() {
        stored();

        assertNull(service.updateBudget(USER_ID, BUDGET_ID, request(null, null, null)).getAmountLimit());
    }

    @Test
    void rejectsAZeroOrNegativeLimit() {
        stored();

        assertRejected(request("0", null, null), HttpStatus.BAD_REQUEST);
        assertRejected(request("-5", null, null), HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsAPeriodWithoutAStartDateAndTheReverse() {
        stored();

        assertRejected(request("100", BudgetPeriod.WEEKLY, null), HttpStatus.BAD_REQUEST);
        assertRejected(request("100", null, "2026-12-01"), HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsALimitWithoutAPeriod() {
        stored();

        assertRejected(request("100", null, null), HttpStatus.BAD_REQUEST);
    }

    @Test
    void aPeriodWithoutALimitIsAllowed() {
        stored();

        Budget updated = service.updateBudget(USER_ID, BUDGET_ID, request(null, BudgetPeriod.WEEKLY, "2026-12-01"));

        assertNull(updated.getAmountLimit());
        assertEquals(BudgetPeriod.WEEKLY, updated.getPeriod());
    }

    @Test
    void anotherUsersOrAMissingBudgetIsNotFound() {
        when(budgetRepository.findByIdAndUserId(any(), any())).thenReturn(Optional.empty());

        assertRejected(request("100", BudgetPeriod.MONTHLY, "2026-12-01"), HttpStatus.NOT_FOUND);
    }

    // ---- Create ----------------------------------------------------------

    private static final UUID CATEGORY_ID = UUID.randomUUID();

    /** A create request naming CATEGORY_ID, the way a client would send it. */
    private static SaveBudgetRequest createRequest(String limit, BudgetPeriod period, String startDate) {
        Category sent = mock(Category.class);
        when(sent.getId()).thenReturn(CATEGORY_ID);

        return new SaveBudgetRequest(
                sent,
                limit == null ? null : new BigDecimal(limit),
                "Groceries",
                period,
                startDate == null ? null : LocalDate.parse(startDate),
                true);
    }

    private void assertCreateRejected(SaveBudgetRequest request, HttpStatus status) {
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.createBudget(USER_ID, request));

        assertEquals(status, error.getStatusCode());
        verify(budgetRepository, never()).save(any());
    }

    @Test
    void creatingUsesYourOwnStoredCategory() {
        Category own = new Category();
        when(categoryRepository.findByIdAndUserId(eq(CATEGORY_ID), eq(USER_ID))).thenReturn(Optional.of(own));
        when(budgetRepository.save(any(Budget.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Budget created = service.createBudget(USER_ID, createRequest("200", BudgetPeriod.MONTHLY, "2026-12-01"));

        // The stored category, never the object the client sent.
        assertSame(own, created.getCategory());
        assertEquals(USER_ID, created.getUserId());
        assertEquals(0, new BigDecimal("200").compareTo(created.getAmountLimit()));
    }

    @Test
    void creatingOnSomeoneElsesCategoryIsNotFound() {
        when(categoryRepository.findByIdAndUserId(eq(CATEGORY_ID), eq(USER_ID))).thenReturn(Optional.empty());

        assertCreateRejected(createRequest(null, null, null), HttpStatus.NOT_FOUND);
    }

    @Test
    void creatingWithoutACategoryIsRejected() {
        SaveBudgetRequest request = new SaveBudgetRequest(null, null, "Extra", null, null, false);

        assertCreateRejected(request, HttpStatus.BAD_REQUEST);
        verifyNoInteractions(categoryRepository);
    }

    @Test
    void creatingFollowsTheSameRulesAsUpdating() {
        when(categoryRepository.findByIdAndUserId(any(), any())).thenReturn(Optional.of(new Category()));

        assertCreateRejected(createRequest("0", BudgetPeriod.MONTHLY, "2026-12-01"), HttpStatus.BAD_REQUEST);
        assertCreateRejected(createRequest("100", null, null), HttpStatus.BAD_REQUEST);
        assertCreateRejected(createRequest(null, BudgetPeriod.MONTHLY, null), HttpStatus.BAD_REQUEST);
    }
}
