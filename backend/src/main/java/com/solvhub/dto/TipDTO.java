package com.solvhub.dto;

import java.time.Instant;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TipDTO {

    private Integer idTip;
    private String title;
    private String slug;
    private String summary;
    private String content;

    // Équipement lié (optionnel)
    private EquipmentDTO equipment;

    // Médias
    private String youtubeUrl;
    private List<String> mediaUrls;

    // Métriques & statut
    private Integer helpfulCount;
    private String status;

    // Catégorie
    private Integer categoryId;
    private String categoryName;
    private String categoryIcon;

    // Auteur
    private Integer authorId;
    private String authorUsername;
    private String authorBadge;

    private Instant createdAt;
    private Instant updatedAt;
}