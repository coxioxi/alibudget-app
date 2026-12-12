package com.coxioxiInc.Budget;

import com.coxioxiInc.Budget.config.SecurityConfig;
import com.coxioxiInc.Budget.services.BudgetService;
import com.coxioxiInc.Budget.services.CategoryService;
import com.coxioxiInc.Budget.services.CreditCardService;
import com.coxioxiInc.Budget.services.ExpenseService;
import com.coxioxiInc.Budget.services.IncomeService;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The allowed origins come from app.cors.allowed-origins (CORS_ALLOWED_ORIGINS
 * when deployed). Set here the way someone might type it: two sites, spaces
 * after the comma and a trailing slash on one.
 */
@WebMvcTest
@Import(SecurityConfig.class)
@TestPropertySource(properties = "app.cors.allowed-origins=https://budget.example.com/, https://staging.budget.example.com")
class CorsSettingsTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private BudgetService budgetService;
    @MockitoBean private CategoryService categoryService;
    @MockitoBean private CreditCardService creditCardService;
    @MockitoBean private ExpenseService expenseService;
    @MockitoBean private IncomeService incomeService;

    @ParameterizedTest
    @ValueSource(strings = {"https://budget.example.com", "https://staging.budget.example.com"})
    void everyConfiguredSiteIsAllowed(String origin) throws Exception {
        mockMvc.perform(preflightFrom(origin))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, origin));
    }

    @Test
    void theLocalFrontendIsNoLongerAllowedOnceOthersAreConfigured() throws Exception {
        mockMvc.perform(preflightFrom("http://localhost:5173"))
                .andExpect(status().isForbidden());
    }

    private static org.springframework.test.web.servlet.RequestBuilder preflightFrom(String origin) {
        return options("/api/expense")
                .header(HttpHeaders.ORIGIN, origin)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization");
    }
}
