package com.coxioxiInc.Budget;

import com.coxioxiInc.Budget.config.SecurityConfig;
import com.coxioxiInc.Budget.services.BudgetService;
import com.coxioxiInc.Budget.services.CategoryService;
import com.coxioxiInc.Budget.services.CreditCardService;
import com.coxioxiInc.Budget.services.ExpenseService;
import com.coxioxiInc.Budget.services.IncomeService;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The security rules every endpoint shares (SecurityConfig): no request gets
 * through without a token, and only the frontend's origin may call the API
 * from a browser. Loads every controller with mocked services, so no database
 * is touched.
 */
@WebMvcTest
@Import(SecurityConfig.class)
class ApiSecurityTests {

    private static final String ID = "00000000-0000-0000-0000-000000000001";
    private static final String FRONTEND_ORIGIN = "http://localhost:5173";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean private BudgetService budgetService;
    @MockitoBean private CategoryService categoryService;
    @MockitoBean private CreditCardService creditCardService;
    @MockitoBean private ExpenseService expenseService;
    @MockitoBean private IncomeService incomeService;

    @ParameterizedTest(name = "{0} {1}")
    @CsvSource({
            "GET,    /api/expense",
            "POST,   /api/expense",
            "PATCH,  /api/expense/" + ID,
            "POST,   /api/expense/" + ID + "/next-cycle",
            "DELETE, /api/expense/" + ID,
            "GET,    /api/expense/total",
            "GET,    /api/income",
            "POST,   /api/income",
            "DELETE, /api/income/" + ID,
            "GET,    /api/category",
            "POST,   /api/category",
            "PUT,    /api/category/order",
            "DELETE, /api/category/" + ID,
            "GET,    /api/budget",
            "PUT,    /api/budget",
            "POST,   /api/budget/general",
            "PATCH,  /api/budget/" + ID,
            "GET,    /api/creditCard",
            "POST,   /api/creditCard",
            "DELETE, /api/creditCard/" + ID,
    })
    void everyEndpointRejectsRequestsWithoutAToken(String method, String path) throws Exception {
        mockMvc.perform(request(HttpMethod.valueOf(method), path)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(budgetService, categoryService, creditCardService, expenseService, incomeService);
    }

    @Test
    void theFrontendMayCallTheApiFromABrowser() throws Exception {
        mockMvc.perform(options("/api/expense")
                        .header(HttpHeaders.ORIGIN, FRONTEND_ORIGIN)
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, FRONTEND_ORIGIN));
    }

    @Test
    void otherWebsitesMayNotCallTheApiFromABrowser() throws Exception {
        mockMvc.perform(options("/api/expense")
                        .header(HttpHeaders.ORIGIN, "https://evil.example")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }
}
