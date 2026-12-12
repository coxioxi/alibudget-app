package com.coxioxiInc.Budget;

import com.coxioxiInc.Budget.config.SecurityConfig;
import com.coxioxiInc.Budget.controllers.CategoryController;
import com.coxioxiInc.Budget.dtos.SaveCategoryRequest;
import com.coxioxiInc.Budget.services.CategoryService;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;
import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = CategoryController.class)
@Import(SecurityConfig.class)
class CategoryControllerTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CategoryService service;

    UUID USER_ID;
    String JSON = """
            {
                "name": "Groceries"
            }
            """;

    @BeforeEach
    void generateUserId() {this.USER_ID = UUID.randomUUID();}

    @Test
    void createCategoryWithoutAuthentication() throws Exception {
        mockMvc.perform(
                post("/api/category")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON)

        ).andExpect(status().isUnauthorized());
    }

    @Test
    void createCategoryWithAuthentication() throws Exception {

        UUID userId = UUID.randomUUID();

        mockMvc.perform(
                post("/api/category")
                        .with(user(userId.toString()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON)
        ).andExpect(status().isOk());

        verify(service).createUserCategory(
                eq(userId),
                any(SaveCategoryRequest.class)
        );
    }

    @Test
    void createCategoryWithJwt() throws Exception {
        mockMvc.perform(
                post("/api/category")
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON)
        ).andExpect(status().isOk());
    }

    @Test
    void updateCategory() throws Exception{
        mockMvc.perform(
                patch("/api/category/{categoryId}", UUID.randomUUID())
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON)
        ).andExpect(status().isOk());
    }

    @Test
    void getAllCategories() throws Exception {
        mockMvc.perform(
                get("/api/category", UUID.randomUUID())
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
        ).andExpect(status().isOk());
    }

    @Test
    void getCategory() throws Exception {
        mockMvc.perform(
                get("/api/category/{name}", UUID.randomUUID())
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON)
        ).andExpect(status().isOk());
    }

    @Test
    void deleteCategory() throws Exception {
        mockMvc.perform(
                delete("/api/category/{categoryId}", UUID.randomUUID())
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
        ).andExpect(status().isOk());
    }

    @Test
    void reorderCategoriesWithoutAuthentication() throws Exception {
        mockMvc.perform(
                put("/api/category/order")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"categoryIds\": []}")
        ).andExpect(status().isUnauthorized());
    }

    private void reorder(UUID first, UUID second, boolean isFixed) throws Exception {
        mockMvc.perform(
                put("/api/category/order")
                        .with(jwt().jwt(jwt -> jwt.subject(USER_ID.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"categoryIds\": [\"" + second + "\", \"" + first + "\"], \"isFixed\": " + isFixed + "}")
        ).andExpect(status().isOk());
    }

    @Test
    void reorderCategoriesForTheFixedTab() throws Exception {
        UUID first = UUID.randomUUID();
        UUID second = UUID.randomUUID();

        reorder(first, second, true);

        verify(service).reorderCategories(USER_ID, java.util.List.of(second, first), true);
    }

    @Test
    void reorderCategoriesForTheNonFixedTab() throws Exception {
        UUID first = UUID.randomUUID();
        UUID second = UUID.randomUUID();

        reorder(first, second, false);

        verify(service).reorderCategories(USER_ID, java.util.List.of(second, first), false);
    }
}
