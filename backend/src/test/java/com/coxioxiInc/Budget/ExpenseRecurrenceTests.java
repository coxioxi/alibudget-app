package com.coxioxiInc.Budget;

import com.coxioxiInc.Budget.dtos.SaveExpenseRequest;
import com.coxioxiInc.Budget.enums.ExpenseFrequency;
import com.coxioxiInc.Budget.enums.ExpenseFrequencyConverter;
import com.coxioxiInc.Budget.enums.ExpenseType;
import com.coxioxiInc.Budget.model.Category;
import com.coxioxiInc.Budget.model.Expense;
import com.coxioxiInc.Budget.repositories.CategoryRepository;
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
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ExpenseRecurrenceTests {

    private static final UUID USER_ID = UUID.randomUUID();

    @Mock
    private ExpensesRepository repository;

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private ExpenseService service;

    private final Category category = new Category();

    @BeforeEach
    void setUp() {
        when(repository.save(any(Expense.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(categoryRepository.findByIdAndUserId(any(), eq(USER_ID))).thenReturn(Optional.of(category));
    }

    private static Expense fixed(ExpenseFrequency frequency, String dueDate, String paidDate) {
        Expense expense = new Expense();
        expense.setExpenseType(ExpenseType.FIXED);
        expense.setFrequency(frequency);
        expense.setDueDate(LocalDate.parse(dueDate));
        expense.setPaidDate(paidDate == null ? null : LocalDate.parse(paidDate));
        expense.setAmount(BigDecimal.TEN);
        return expense;
    }

    private Expense load(Expense expense, String today) {
        when(repository.findAllByUserId(USER_ID)).thenReturn(List.of(expense));
        return service.getAllExpenses(USER_ID, LocalDate.parse(today)).get(0);
    }

    @Test
    void paidOnTimeStaysPaidOnTheDueDate() {
        Expense expense = load(fixed(ExpenseFrequency.MONTHLY, "2026-10-05", "2026-10-01"), "2026-10-05");

        assertEquals(LocalDate.parse("2026-10-01"), expense.getPaidDate());
        verify(repository, never()).saveAll(anyList());
    }

    @Test
    void paidOnTimeRollsOverTheDayAfterTheDueDate() {
        Expense expense = load(fixed(ExpenseFrequency.MONTHLY, "2026-10-05", "2026-10-01"), "2026-10-06");

        assertNull(expense.getPaidDate());
        assertEquals(LocalDate.parse("2026-11-05"), expense.getDueDate());
        verify(repository).saveAll(anyList());
    }

    @Test
    void paidLateStaysPaidThatDayAndRollsOverTheNext() {
        Expense sameDay = load(fixed(ExpenseFrequency.MONTHLY, "2026-10-05", "2026-10-20"), "2026-10-20");
        assertNotNull(sameDay.getPaidDate());

        Expense nextDay = load(fixed(ExpenseFrequency.MONTHLY, "2026-10-05", "2026-10-20"), "2026-10-21");
        assertNull(nextDay.getPaidDate());
        assertEquals(LocalDate.parse("2026-11-05"), nextDay.getDueDate());
    }

    @Test
    void onlyPaidFixedExpensesWithAFrequencyAreRolledOver() {
        assertEquals(LocalDate.parse("2026-10-05"),
                load(fixed(ExpenseFrequency.MONTHLY, "2026-10-05", null), "2026-12-01").getDueDate());
        assertNotNull(load(fixed(null, "2026-10-05", "2026-10-01"), "2026-12-01").getPaidDate());

        // Same dates and frequency, but not a fixed expense.
        for (ExpenseType type : new ExpenseType[] {ExpenseType.CREDIT_CARD, ExpenseType.NON_FIXED, null}) {
            Expense other = fixed(ExpenseFrequency.MONTHLY, "2026-10-05", "2026-10-01");
            other.setExpenseType(type);
            assertNotNull(load(other, "2026-12-01").getPaidDate(), "type " + type);
        }

        verify(repository, never()).saveAll(anyList());
    }

    @Test
    void advancesOnePeriodAtATimeSoMissedPeriodsShowAsOverdue() {
        Expense expense = load(fixed(ExpenseFrequency.MONTHLY, "2026-10-05", "2026-10-01"), "2027-01-10");

        assertEquals(LocalDate.parse("2026-11-05"), expense.getDueDate());
        assertNull(expense.getPaidDate());
    }

    @Test
    void weeklyAndBiweeklyStepsCrossMonthAndYearBoundaries() {
        assertEquals(LocalDate.parse("2026-11-05"),
                load(fixed(ExpenseFrequency.WEEKLY, "2026-10-29", "2026-10-29"), "2026-10-30").getDueDate());
        assertEquals(LocalDate.parse("2027-01-08"),
                load(fixed(ExpenseFrequency.BIWEEKLY, "2026-12-25", "2026-12-20"), "2026-12-26").getDueDate());
    }

    @Test
    void monthlyScheduleDoesNotDriftThroughShortMonths() {
        Expense expense = fixed(ExpenseFrequency.MONTHLY, "2026-01-31", "2026-01-30");
        expense.setRecurrenceStartDate(LocalDate.parse("2026-01-31"));

        load(expense, "2026-02-01");
        assertEquals(LocalDate.parse("2026-02-28"), expense.getDueDate());

        expense.setPaidDate(LocalDate.parse("2026-02-27"));
        load(expense, "2026-03-01");
        assertEquals(LocalDate.parse("2026-03-31"), expense.getDueDate());
    }

    @Test
    void existingExpensesWithoutAStartDateBeginTheirScheduleAtTheDueDate() {
        Expense expense = load(fixed(ExpenseFrequency.MONTHLY, "2026-10-05", "2026-10-01"), "2026-10-06");

        assertEquals(LocalDate.parse("2026-10-05"), expense.getRecurrenceStartDate());
    }

    @Test
    void creatingARecurringFixedExpenseStartsItsScheduleAtTheDueDate() {
        SaveExpenseRequest request = new SaveExpenseRequest();
        request.setCategoryId(UUID.randomUUID());
        request.setExpenseType(ExpenseType.FIXED);
        request.setFrequency(ExpenseFrequency.MONTHLY);
        request.setDueDate(LocalDate.parse("2026-01-31"));

        assertEquals(LocalDate.parse("2026-01-31"), service.createExpense(USER_ID, request).getRecurrenceStartDate());
    }

    @Test
    void anExpenseCannotUseSomeoneElsesCategory() {
        UUID otherUser = UUID.randomUUID();
        when(categoryRepository.findByIdAndUserId(any(), eq(otherUser))).thenReturn(Optional.empty());

        SaveExpenseRequest request = new SaveExpenseRequest();
        request.setCategoryId(UUID.randomUUID());
        request.setExpenseType(ExpenseType.NON_FIXED);

        assertThrows(RuntimeException.class, () -> service.createExpense(otherUser, request));
        verify(repository, never()).save(any(Expense.class));
    }

    @Test
    void editingOtherFieldsKeepsTheScheduleButChangingTheDueDateRestartsIt() {
        Expense stored = fixed(ExpenseFrequency.MONTHLY, "2026-02-28", null);
        stored.setRecurrenceStartDate(LocalDate.parse("2026-01-31"));
        when(repository.findByIdAndUserId(any(), any())).thenReturn(Optional.of(stored));

        SaveExpenseRequest request = new SaveExpenseRequest();
        request.setCategoryId(UUID.randomUUID());
        request.setExpenseType(ExpenseType.FIXED);
        request.setFrequency(ExpenseFrequency.MONTHLY);
        request.setDueDate(LocalDate.parse("2026-02-28"));
        request.setAmount(BigDecimal.ONE);

        Expense amountEdited = service.updateExpense(UUID.randomUUID(), USER_ID, request, LocalDate.parse("2026-02-10"));
        assertEquals(LocalDate.parse("2026-01-31"), amountEdited.getRecurrenceStartDate());

        request.setDueDate(LocalDate.parse("2026-02-15"));
        Expense dueDateEdited = service.updateExpense(UUID.randomUUID(), USER_ID, request, LocalDate.parse("2026-02-10"));
        assertEquals(LocalDate.parse("2026-02-15"), dueDateEdited.getRecurrenceStartDate());
    }

    @Test
    void movingAnOverdueExpenseToItsNextCycleKeepsTheSchedule() {
        Expense stored = fixed(ExpenseFrequency.MONTHLY, "2026-02-28", null);
        stored.setRecurrenceStartDate(LocalDate.parse("2026-01-31"));
        when(repository.findByIdAndUserId(any(), any())).thenReturn(Optional.of(stored));

        Expense moved = service.moveToNextCycle(UUID.randomUUID(), USER_ID);

        assertEquals(LocalDate.parse("2026-03-31"), moved.getDueDate());
        assertEquals(LocalDate.parse("2026-01-31"), moved.getRecurrenceStartDate());
        assertNull(moved.getPaidDate());
        verify(repository).save(stored);
    }

    @Test
    void onlyRecurringFixedExpensesCanMoveToANextCycle() {
        Expense noFrequency = fixed(null, "2026-02-28", null);
        when(repository.findByIdAndUserId(any(), any())).thenReturn(Optional.of(noFrequency));

        ResponseStatusException badRequest = assertThrows(ResponseStatusException.class,
                () -> service.moveToNextCycle(UUID.randomUUID(), USER_ID));
        assertEquals(HttpStatus.BAD_REQUEST, badRequest.getStatusCode());

        when(repository.findByIdAndUserId(any(), any())).thenReturn(Optional.empty());

        ResponseStatusException notFound = assertThrows(ResponseStatusException.class,
                () -> service.moveToNextCycle(UUID.randomUUID(), USER_ID));
        assertEquals(HttpStatus.NOT_FOUND, notFound.getStatusCode());
        verify(repository, never()).save(any(Expense.class));
    }

    @Test
    void storedFrequenciesThatNoLongerExistLoadAsNoFrequency() {
        ExpenseFrequencyConverter converter = new ExpenseFrequencyConverter();

        assertEquals(ExpenseFrequency.MONTHLY, converter.convertToEntityAttribute("MONTHLY"));
        assertNull(converter.convertToEntityAttribute("ONCE"));
        assertNull(converter.convertToEntityAttribute(null));
        assertEquals("BIWEEKLY", converter.convertToDatabaseColumn(ExpenseFrequency.BIWEEKLY));
    }
}
