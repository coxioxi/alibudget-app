import { API_BASE } from "../config";
import { useCallback, useEffect, useState } from "react";
import { UserAuth } from "../context/AuthContext";
import type { Category } from "../types/category";
import ExpenseCard from "../components/dashboard/expenses/ExpenseCard";
import CategorySpendingCard from "../components/dashboard/expenses/CategorySpendingCard";
import IncomeCard from "../components/dashboard/income/IncomeCard";
import BudgetCard from "../components/dashboard/budgets/BudgetCard";
import FinanceOverviewCard from "../components/dashboard/overview/FinanceOverviewCard";
import Sidebar from "../components/layout/Sidebar";

const Dashboard = () => {
    const { session } = UserAuth();

    // Bumped when any details window closes (expenses, income or budgets), so
    // the cards and the overview reload whatever was changed there.
    const [dataVersion, setDataVersion] = useState(0);
    const handleDataChanged = useCallback(
        () => setDataVersion((version) => version + 1),
        []
    );

    useEffect(() => {
        const ensureUndefinedCategory = async () => {
            if (!session) return;

            const headers = {
                Authorization: `Bearer ${session.access_token}`,
                "Content-Type": "application/json",
            };

            try {
                // Fetch the user's existing categories
                const response = await fetch(
                    `${API_BASE}/api/category`,
                    { headers }
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch categories");
                }

                const categories: Category[] = await response.json();

                // Check whether Undefined already exists
                const undefinedExists = categories.some(
                    category =>
                        category.name.toLowerCase() === "undefined"
                );

                // Create it if it doesn't exist
                if (!undefinedExists) {
                    const createResponse = await fetch(
                        `${API_BASE}/api/category`,
                        {
                            method: "POST",
                            headers,
                            body: JSON.stringify({
                                name: "Undefined",
                                color: "#808080",
                            }),
                        }
                    );

                    if (!createResponse.ok) {
                        throw new Error(
                            "Failed to create Undefined category"
                        );
                    }
                }
            } catch (error) {
                console.error(
                    "Error ensuring Undefined category exists:",
                    error
                );
            }
        };

        // Every account has one general budget (no category). The endpoint
        // creates it the first time and returns the existing one after that,
        // so calling it on each load is safe.
        const ensureGeneralBudget = async () => {
            if (!session) return;

            try {
                const response = await fetch(
                    `${API_BASE}/api/budget/general`,
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to create the general budget");
                }
            } catch (error) {
                console.error(
                    "Error ensuring the general budget exists:",
                    error
                );
            }
        };

        ensureUndefinedCategory();
        ensureGeneralBudget();
    }, [session]);

    return (
        <main>
            <Sidebar />
            <IncomeCard onDetailsClosed={handleDataChanged} />
            <ExpenseCard
                dataVersion={dataVersion}
                onDetailsClosed={handleDataChanged}
            />
            <CategorySpendingCard dataVersion={dataVersion} />
            <BudgetCard dataVersion={dataVersion} onDetailsClosed={handleDataChanged} />
            <FinanceOverviewCard dataVersion={dataVersion} />
        </main>
    );
};

export default Dashboard;
