package com.solvhub.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CategoryDTO {

    private Integer idCategory;
    private String name;
    private String icon;
    private Long problemCount;
    private String slug;

    public CategoryDTO(Integer idCategory, String name, String icon, Long problemCount) {
        this.idCategory = idCategory;
        this.name = name;
        this.icon = icon;
        this.problemCount = problemCount;
    }
}