package com.coxioxiInc.Budget;

import com.coxioxiInc.Budget.dtos.SaveExpenseRequest;
import com.coxioxiInc.Budget.enums.ExpenseType;
import com.coxioxiInc.Budget.model.Category;
import com.coxioxiInc.Budget.model.CreditCard;
import com.coxioxiInc.Budget.model.Expense;
import com.coxioxiInc.Budget.repositories.CategoryRepository;
import com.coxioxiInc.Budget.repositories.CreditCardRepository;
import com.coxioxiInc.Budget.repositories.ExpensesRepository;
import com.coxioxiInc.Budget.services.ExpenseService;
import org.junit.jupiter.api.BeforeEach;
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

/** Expenses may only belong to the signed-in user's own credit cards. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ExpenseCreditCardTests {

    private static final UUID USER_ID = UUID.randomUUID();
    private static final UUID OWN_CARD_ID = UUID.randomUUID();
    // Another user's card, or one that doesn't exist: either way, not found for this user.
    private static final UUID OTHER_CARD_ID = UUID.randomUUID();
    private static final LocalDate TODAY = LocalDate.parse("2026-11-12");

    @Mock
    private ExpensesRepository expensesRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private CreditCardRepository creditCardRepository;

    @InjectMocks
    private ExpenseService service;

    @BeforeEach
    void setUp() {
        when(expensesRepository.save(any(Expense.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(categoryRepository.findByIdAndUserId(any(), eq(USER_ID))).thenReturn(Optional.of(new Category()));
        when(creditCardRepository.findByIdAndUserId(eq(OWN_CARD_ID), eq(USER_ID))).thenReturn(Optional.of(new CreditCard()));
        when(creditCardRepository.findByIdAndUserId(eq(OTHER_CARD_ID), eq(USER_ID))).thenReturn(Optional.empty());
    }

    private static SaveExpenseRequest request(ExpenseType type, UUID creditCardId) {
        SaveExpenseRequest request = new SaveExpenseRequest();
        request.setCategoryId(UUID.randomUUID());
        request.setAmount(BigDecimal.TEN);
        request.setExpenseType(type);
        request.setCreditCardId(creditCardId);
        request.setDate(LocalDate.parse("2026-11-10"));
        request.setDueDate(LocalDate.parse("2026-12-05"));
        return request;
    }

    private static void assertBadRequest(Runnable action) {
        ResponseStatusException error = assertThrows(ResponseStatusException.class, action::run);
        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
    }

    // ---- create -------------------------------------------------------------

    @Test
    void creatingOnYourOwnCardKeepsTheCard() {
        Expense created = service.createExpense(USER_ID, request(ExpenseType.CREDIT_CARD, OWN_CARD_ID));

        assertEquals(OWN_CARD_ID, created.getCreditCardId());
    }

    @Test
    void creatingOnSomeoneElsesCardIsRejected() {
        assertBadRequest(() -> service.createExpense(USER_ID, request(ExpenseType.CREDIT_CARD, OTHER_CARD_ID)));

        verify(expensesRepository, never()).save(any());
    }

    @Test
    void otherExpenseTypesNeverKeepACard() {
        for (ExpenseType type : new ExpenseType[] {ExpenseType.NON_FIXED, ExpenseType.FIXED}) {
            // Even another user's card id is simply dropped, not looked up.
            assertNull(service.createExpense(USER_ID, request(type, OTHER_CARD_ID)).getCreditCardId(), "type " + type);
        }

        verify(creditCardRepository, never()).findByIdAndUserId(any(), any());
    }

    @Test
    void aCreditCardExpenseWithoutACardIsAllowed() {
        // Kept so older credit card expenses stay editable before they're assigned a card.
        assertNull(service.createExpense(USER_ID, request(ExpenseType.CREDIT_CARD, null)).getCreditCardId());
    }

    // ---- update -------------------------------------------------------------

    private Expense storedOnOwnCard() {
        Expense stored = new Expense();
        stored.setExpenseType(ExpenseType.CREDIT_CARD);
        stored.setCreditCardId(OWN_CARD_ID);
        stored.setAmount(BigDecimal.ONE);
        when(expensesRepository.findByIdAndUserId(any(), eq(USER_ID))).thenReturn(Optional.of(stored));
        return stored;
    }

    @Test
    void editingKeepsYourOwnCard() {
        storedOnOwnCard();

        Expense updated = service.updateExpense(UUID.randomUUID(), USER_ID, request(ExpenseType.CREDIT_CARD, OWN_CARD_ID), TODAY);

        assertEquals(OWN_CARD_ID, updated.getCreditCardId());
        assertEquals(BigDecimal.TEN, updated.getAmount());
    }

    @Test
    void editingCannotMoveAnExpenseOntoSomeoneElsesCard() {
        Expense stored = storedOnOwnCard();

        assertBadRequest(() -> service.updateExpense(UUID.randomUUID(), USER_ID, request(ExpenseType.CREDIT_CARD, OTHER_CARD_ID), TODAY));

        // Rejected before anything changed, and nothing saved.
        assertEquals(OWN_CARD_ID, stored.getCreditCardId());
        assertEquals(BigDecimal.ONE, stored.getAmount());
        verify(expensesRepository, never()).save(any());
    }

    @Test
    void changingTheTypeAwayFromCreditCardClearsTheCard() {
        storedOnOwnCard();

        Expense updated = service.updateExpense(UUID.randomUUID(), USER_ID, request(ExpenseType.NON_FIXED, OWN_CARD_ID), TODAY);

        assertNull(updated.getCreditCardId());
    }
}
