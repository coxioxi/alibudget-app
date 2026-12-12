package com.coxioxiInc.Budget.dtos;

import java.awt.*;
import java.util.HexFormat;

public class SaveCategoryRequest {
    private String name;
    private Color color;

    public void setName(String name){
        this.name = name;
    }

    public void setColor(String color) {this.color = Color.decode(color);}

    public String getName() {
        return name;
    }

    public Color getColor() {return color;}
}
