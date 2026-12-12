import { API_BASE } from "../../../config";
import { useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import type { Category, HexColor } from "../../../types/category";
import {
    DEFAULT_CATEGORY_COLOR,
    getCategoryColor,
} from "../../../utils/categoryColor";
import "../../shared/forms.css";
import "./CategoryForm.css";

interface CategoryFormProps {
    // Used to catch duplicate names; the backend returns the existing category
    // instead of an error when the name is already taken.
    existingCategories: Category[];
    onClose: () => void;
    onCategoryCreated?: (category: Category) => void;
    // When provided, the form edits this category instead of creating a new one.
    category?: Category;
    onCategoryUpdated?: (category: Category) => void;
}

function CategoryForm({
    existingCategories,
    onClose,
    onCategoryCreated,
    category: categoryToEdit,
    onCategoryUpdated,
}: CategoryFormProps) {
    const { session } = UserAuth();

    const isEditing = categoryToEdit !== undefined;

    const [name, setName] = useState(categoryToEdit?.name ?? "");
    const [color, setColor] = useState<HexColor>(
        categoryToEdit ? getCategoryColor(categoryToEdit) : DEFAULT_CATEGORY_COLOR
    );
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        if (!session) {
            setError(
                isEditing
                    ? "Please sign in before editing a category."
                    : "Please sign in before adding a category."
            );
            return;
        }

        const trimmedName = name.trim();

        if (!trimmedName) {
            setError("Please enter a category name.");
            return;
        }

        const otherCategories = existingCategories.filter(
            (category) => category.id !== categoryToEdit?.id
        );

        if (otherCategories.some((category) => category.name === trimmedName)) {
            setError(`A category named "${trimmedName}" already exists.`);
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await fetch(
                categoryToEdit
                    ? `${API_BASE}/api/category/${categoryToEdit.id}`
                    : `${API_BASE}/api/category`,
                {
                    method: categoryToEdit ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${session.access_token}`,
                    },
                    body: JSON.stringify({
                        name: trimmedName,
                        color,
                    }),
                }
            );

            if (!response.ok) {
                throw new Error(
                    isEditing
                        ? "Failed to update category."
                        : "Failed to create category."
                );
            }

            const savedCategory: Category = await response.json();

            if (otherCategories.some((category) => category.id === savedCategory.id)) {
                setError(`A category named "${trimmedName}" already exists.`);
                return;
            }

            if (categoryToEdit) {
                // The backend can answer with the category unchanged instead of
                // an error, so check the save actually happened.
                if (
                    savedCategory.name !== trimmedName ||
                    getCategoryColor(savedCategory) !== color.toLowerCase()
                ) {
                    setError("The changes were not saved. Please try again.");
                    return;
                }

                onCategoryUpdated?.(savedCategory);
            } else {
                onCategoryCreated?.(savedCategory);
            }

            onClose();
        } catch {
            setError(
                isEditing
                    ? "Failed to update category. Please try again."
                    : "Failed to create category. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form className="expense-form" onSubmit={handleSubmit}>
            <h2>{isEditing ? "Edit Category" : "Add Category"}</h2>

            <label htmlFor="category-name">Name:</label>
            <input
                id="category-name"
                type="text"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={255}
                required
            />

            <label htmlFor="category-color">Color:</label>
            <div className="category-form-color">
                <input
                    id="category-color"
                    type="color"
                    name="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value as HexColor)}
                />
                <span className="category-form-color-value">{color}</span>
            </div>

            {error && (
                <p className="expense-form-error" role="alert">
                    {error}
                </p>
            )}

            <button type="submit" disabled={isSubmitting}>
                {isEditing
                    ? isSubmitting ? "Saving..." : "Save Changes"
                    : isSubmitting ? "Adding..." : "Add Category"}
            </button>
        </form>
    );
}

export default CategoryForm;
