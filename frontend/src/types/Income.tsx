export type IncomeFrequency = 
| "ONCE"
| "WEEKLY"
| "BIWEEKLY"
| "MONTHLY"

export type Income = {
    id: string;
    source: string;
    amount: number;
    frequency: IncomeFrequency;
    date: string;
}

export type CreateIncomeRequest = {
    source: string;
    amount: number;
    frequency: IncomeFrequency;
    date: string;
};
