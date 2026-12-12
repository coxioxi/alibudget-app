package com.coxioxiInc.Budget.services;

import com.coxioxiInc.Budget.dtos.SaveExpenseRequest;
import com.coxioxiInc.Budget.enums.ExpenseFrequency;
import com.coxioxiInc.Budget.enums.ExpenseType;
import com.coxioxiInc.Budget.model.Category;
import com.coxioxiInc.Budget.model.Expense;
import com.coxioxiInc.Budget.repositories.CategoryRepository;
import com.coxioxiInc.Budget.repositories.CreditCardRepository;
import com.coxioxiInc.Budget.repositories.ExpensesRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class ExpenseService {

    @Autowired
    private ExpensesRepository expensesRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private CreditCardRepository creditCardRepository;

    public Expense createExpense(UUID userId, SaveExpenseRequest request) {
        Expense expense = new Expense();

        Category category = categoryRepository.findByIdAndUserId(request.getCategoryId(), userId)
                .orElseThrow(() -> new RuntimeException("Category not found"));

        expense.setUserId(userId);
        expense.setCreditCardId(validateCreditCardId(request, userId));
        expense.setCategory(category);
        expense.setAmount(request.getAmount());
        expense.setDate(request.getDate());
        expense.setDueDate(request.getDueDate());
        expense.setPaidDate(request.getPaidDate());
        expense.setDescription(request.getDescription());
        expense.setExpenseType(request.getExpenseType());
        expense.setFrequency(request.getFrequency());
        expense.setRecurrenceStartDate(isRecurringFixed(expense) ? expense.getDueDate() : null);

        return expensesRepository.save(expense);
    }

    public Expense updateExpense(UUID expenseId, UUID userId, SaveExpenseRequest request, LocalDate today) {
        Expense expense = expensesRepository.findByIdAndUserId(expenseId, userId).orElseThrow(() -> new RuntimeException("Expense not found"));

        // Editing the due date or frequency starts a new schedule; any other
        // edit (amount, paid checkbox, ...) keeps the existing one.
        boolean scheduleChanged = !Objects.equals(expense.getDueDate(), request.getDueDate())
                || expense.getFrequency() != request.getFrequency()
                || expense.getRecurrenceStartDate() == null;

        Category category = categoryRepository.findByIdAndUserId(request.getCategoryId(), userId)
                .orElseThrow(() -> new RuntimeException("Category not found"));

        expense.setUserId(userId);
        expense.setCreditCardId(validateCreditCardId(request, userId));
        expense.setCategory(category);
        expense.setAmount(request.getAmount());
        expense.setDate(request.getDate());
        expense.setDueDate(request.getDueDate());
        expense.setPaidDate(request.getPaidDate());
        expense.setDescription(request.getDescription());
        expense.setExpenseType(request.getExpenseType());
        expense.setFrequency(request.getFrequency());

        if (!isRecurringFixed(expense)) {
            expense.setRecurrenceStartDate(null);
        } else if (scheduleChanged) {
            expense.setRecurrenceStartDate(expense.getDueDate());
        }

        // The edit itself can end the current period (e.g. a due date moved into the past on a paid expense).
        rollOverIfPeriodEnded(expense, today);

        return expensesRepository.save(expense);
    }

    /**
     * Checks if a credit card is valid and belongs to this user
     *
     * @param request Create or update request
     * @param userId The signed-in user, who must own the card.
     * @throws ResponseStatusException so that the front end knows why the request was rejected
     * @return The validated credit card id retrieved from the request
     */
    private UUID validateCreditCardId(SaveExpenseRequest request, UUID userId) {
        if(request.getExpenseType() != ExpenseType.CREDIT_CARD || request.getCreditCardId() == null)
            return null;

        if (creditCardRepository.findByIdAndUserId(request.getCreditCardId(), userId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Credit card not found");
        }

        return request.getCreditCardId();
    }

    /**
     * Returns the user's expenses, first moving any paid recurring expense
     * whose period has ended on to its next period. Expenses that don't need
     * it are left untouched, so calling this repeatedly writes nothing extra.
     */
    @Transactional
    public List<Expense> getAllExpenses(UUID userId, LocalDate today) {
        List<Expense> expenses = expensesRepository.findAllByUserId(userId);
        List<Expense> rolledOver = new ArrayList<>();

        for (Expense expense : expenses) {
            if (rollOverIfPeriodEnded(expense, today)) {
                rolledOver.add(expense);
            }
        }

        if (!rolledOver.isEmpty()) {
            expensesRepository.saveAll(rolledOver);
        }

        return expenses;
    }

    /**
     * Skips an unpaid recurring fixed expense to its next period without
     * paying it, e.g. when an overdue bill was settled some other way. Like
     * the automatic roll over, it advances one period along the schedule.
     *
     * @throws ResponseStatusException 404 if the expense isn't the user's,
     *         400 if it isn't a recurring fixed expense with a due date.
     */
    public Expense moveToNextCycle(UUID expenseId, UUID userId) {
        Expense expense = expensesRepository.findByIdAndUserId(expenseId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Expense not found"));

        if (!isRecurringFixed(expense) || expense.getDueDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only recurring fixed expenses have a next cycle");
        }

        advanceToNextPeriod(expense);

        return expensesRepository.save(expense);
    }

    public List<Expense> getExpenseByCategory(UUID userId, UUID categoryId) {
        return expensesRepository.findByCategoryIdAndUserId(categoryId, userId);
    }

    public BigDecimal getTotalExpenseAmount(UUID userId) {
        return expensesRepository.sumTotalExpenseAmounts(userId);
    }

    public BigDecimal getExpenseInTimeWindow(LocalDate startDate, LocalDate endDate, UUID userId) {
        return expensesRepository.sumAmountsByDateRangeAndUserId(startDate, endDate, userId);
    }

    private static boolean isRecurringFixed(Expense expense) {
        return expense.getExpenseType() == ExpenseType.FIXED && expense.getFrequency() != null;
    }

    /**
     * Moves a paid recurring expense to its next period once the current one
     * has ended: the due date advances along its schedule, and it becomes
     * unpaid. Returns whether anything changed.
     *
     * The period ends once today is past both the due date and the paid date:
     * - Paid on or before the due date: it stays paid until the due date passes.
     * - Paid late: the payment settles the overdue period, so it stays paid for
     *   the rest of that day and moves to the next period the day after.
     *
     * Only one period is advanced at a time, so periods missed in between show
     * up as overdue instead of being skipped silently.
     */
    private static boolean rollOverIfPeriodEnded(Expense expense, LocalDate today) {
        LocalDate dueDate = expense.getDueDate();
        LocalDate paidDate = expense.getPaidDate();

        if (!isRecurringFixed(expense) || dueDate == null || paidDate == null) {
            return false;
        }

        LocalDate periodEnd = paidDate.isAfter(dueDate) ? paidDate : dueDate;

        if (!today.isAfter(periodEnd)) {
            return false;
        }

        advanceToNextPeriod(expense);

        return true;
    }

    /** Moves the due date to the next occurrence of the schedule, unpaid. */
    private static void advanceToNextPeriod(Expense expense) {
        LocalDate dueDate = expense.getDueDate();

        // Expenses saved before the start date existed begin their schedule here.
        LocalDate startDate = expense.getRecurrenceStartDate() != null
                ? expense.getRecurrenceStartDate()
                : dueDate;

        expense.setRecurrenceStartDate(startDate);
        expense.setDueDate(nextOccurrenceAfter(startDate, expense.getFrequency(), dueDate));
        expense.setPaidDate(null);
    }

    private static LocalDate nextOccurrenceAfter(LocalDate startDate, ExpenseFrequency frequency, LocalDate after) {
        long n = 0;
        LocalDate occurrence = frequency.occurrence(startDate, n);

        while (!occurrence.isAfter(after)) {
            occurrence = frequency.occurrence(startDate, ++n);
        }

        return occurrence;
    }

    @Transactional
    public void deleteExpense(UUID expenseId, UUID userId) {
        expensesRepository.deleteByIdAndUserId(expenseId, userId).orElseThrow(() -> new RuntimeException("Category not found"));
    }
}
