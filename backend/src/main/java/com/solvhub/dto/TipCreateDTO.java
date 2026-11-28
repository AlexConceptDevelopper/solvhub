package com.solvhub.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TipCreateDTO {

    private String title;
    private String summary;
    private String content;

    // Médias
    private String youtubeUrl;
    private List<String> mediaUrls;

    // Relations obligatoires / optionnelles
    private Integer categoryId;
    private Integer userId;

    // Équipement : soit un ID existant, soit création/récupération via marque / modèle / année
    private Integer equipmentId;
    private String equipmentBrand;
    private String equipmentModel;
    private Integer equipmentYear;
}