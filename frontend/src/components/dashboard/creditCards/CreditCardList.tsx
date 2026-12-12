import type { CreditCard } from "../../../types/creditCard";
import CreditCardItem from "./CreditCardItem";
import "../../shared/details-window.css";

interface CreditCardListProps {
    creditCards: CreditCard[];
    loading: boolean;
    error: string;
    onSelect: (creditCard: CreditCard) => void;
    onEdit: (creditCard: CreditCard) => void;
    onDelete: (creditCard: CreditCard) => void;
}

// The Credit Card tab's first view: the user's cards. Selecting one shows
// its expenses in the details window.
function CreditCardList({
    creditCards,
    loading,
    error,
    onSelect,
    onEdit,
    onDelete,
}: CreditCardListProps) {
    if (loading) {
        return <p className="details-message">Loading credit cards...</p>;
    }

    if (error) {
        return <p className="details-error">{error}</p>;
    }

    if (creditCards.length === 0) {
        return (
            <p className="details-message">
                No credit cards yet. Add one to start tracking its expenses.
            </p>
        );
    }

    return (
        <div className="details-list">
            {creditCards.map((creditCard) => (
                <CreditCardItem
                    key={creditCard.id}
                    creditCard={creditCard}
                    onSelect={onSelect}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            ))}
        </div>
    );
}

export default CreditCardList;
