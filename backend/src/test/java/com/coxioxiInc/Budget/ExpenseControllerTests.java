package com.coxioxiInc.Budget;

import com.coxioxiInc.Budget.config.SecurityConfig;
import com.coxioxiInc.Budget.controllers.ExpenseController;
import com.coxioxiInc.Budget.services.ExpenseService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;


@WebMvcTest(controllers = ExpenseController.class)
@Import(SecurityConfig.class)
public class ExpenseControllerTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ExpenseService service;

    private UUID USER_ID;

    private final String JSON = """ 
            { 
                "categoryId": "00000000-0000-0000-0000-000000000001", 
                "date": "2026-09-15T14:30:45", 
                "dueDate": "2026-10-01T14:30:45", 
                "amount": 500.00, 
                "paid": false, 
                "fixed": true, 
                "credit": false, 
                "description": "Monthly rent" 
            } 
            """;

    @BeforeEach
    void generateUserId() {
        this.USER_ID = UUID.randomUUID();
    }

    @Test
    void createExpenseWithoutAuthentication() throws Exception {
        mockMvc.perform(
                post("/api/expense")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON)
        ).andExpect(status().isUnauthorized());
    }

    @Test
    void createExpenseWithAuthentication() throws Exception {
        mockMvc.perform(
                post("/api/expense")
                        .with(user(USER_ID.toString()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON)
        ).andExpect(status().isOk());
    }

    @Test
    void createExpenseWithJwt() throws Exception {
        mockMvc.perform(
                post("/api/expense")
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON)
        ).andExpect(status().isOk());
    }

    @Test
    void updateExpense() throws Exception {
        mockMvc.perform(
                patch("/api/expense/{expenseId}", UUID.randomUUID())
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON)
        ).andExpect(status().isOk());
    }

    @Test
    void getAllExpenses() throws Exception {
        mockMvc.perform(
                get("/api/expense")
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
        ).andExpect(status().isOk());
    }

    @Test
    void getExpensesByCategory() throws Exception {
        mockMvc.perform(
                get("/api/expense/{categoryId}", UUID.randomUUID())
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
        ).andExpect(status().isOk());
    }

    @Test
    void deleteExpense() throws Exception {
        mockMvc.perform(
                delete("/api/expense/{expenseId}", UUID.randomUUID())
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
        ).andExpect(status().isOk());
    }
}