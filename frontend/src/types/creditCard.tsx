// A credit card as returned by GET/POST/PATCH /api/creditCard.
export type CreditCard = {
    id: string;
    // Shown as the card's name.
    bankName: string;
    creditLimit: number | null;
    // "YYYY-MM-DD".
    dueDate: string | null;
    paidDate: string | null;
    // Category ids in this card's order; null until the user reorders.
    categoryPositions: string[] | null;
    userId: string;
};

export type SaveCreditCardRequest = {
    id?: string;
    bankName: string;
    creditLimit: number | null;
    dueDate: string | null;
};
