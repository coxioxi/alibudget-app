package com.coxioxiInc.Budget.model;

import jakarta.persistence.*;

import java.awt.*;
import java.util.UUID;

@Entity
@Table(
        name="category",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"userId", "name"})
        }
)
public class Category {

    @Id
    @GeneratedValue
    private UUID id;

    @Column(name = "userId", nullable = false)
    private UUID userId;

    private String name;

    private Color color;

    /**
     * Position in the user's category list (0 = first). Null for categories
     * created before ordering existed; those are listed last.
     */

    // The display order on the non-fixed expenses tab
    private Integer nonFixedDisplayOrder;

    // The display order on the fixed expenses tab
    private Integer fixedDisplayOrder;

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setColor(Color color) {
        this.color = color;
    }

    public void setNonFixedDisplayOrder(Integer displayOrder) {
        this.nonFixedDisplayOrder = displayOrder;
    }

    public void setFixedDisplayOrder(Integer displayOrder) {this.fixedDisplayOrder = displayOrder;}

    public UUID getId() {return id;}

    public Color getColor() {
        return color;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getName() {
        return name;
    }

    public Integer getNonFixedDisplayOrder() {
        return nonFixedDisplayOrder;
    }

    public Integer getFixedDisplayOrder() {return fixedDisplayOrder;}
}
