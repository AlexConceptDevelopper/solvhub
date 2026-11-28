package com.solvhub.mapper;

import java.time.Instant;
import java.util.Collections;
import java.util.List;

import org.springframework.stereotype.Component;

import com.solvhub.dto.TipCreateDTO;
import com.solvhub.dto.TipDTO;
import com.solvhub.model.Category;
import com.solvhub.model.Equipment;
import com.solvhub.model.Tip;
import com.solvhub.model.User;

@Component
public class TipMapper {

    private final EquipmentMapper equipmentMapper;

    public TipMapper(EquipmentMapper equipmentMapper) {
        this.equipmentMapper = equipmentMapper;
    }

    public TipDTO toDTO(Tip tip) {
        if (tip == null) {
            return null;
        }

        TipDTO dto = new TipDTO();
        dto.setIdTip(tip.getIdTip());
        dto.setTitle(tip.getTitle());
        dto.setSlug(tip.getSlug());
        dto.setSummary(tip.getSummary());
        dto.setContent(tip.getContent());

        // Équipement optionnel
        dto.setEquipment(
                tip.getEquipment() != null ? equipmentMapper.toDTO(tip.getEquipment()) : null
        );

        // Médias
        dto.setYoutubeUrl(tip.getYoutubeUrl());
        dto.setMediaUrls(
                tip.getMediaUrls() != null
                        ? List.copyOf(tip.getMediaUrls())
                        : Collections.emptyList()
        );

        // Métriques & statut
        dto.setHelpfulCount(tip.getHelpfulCount() != null ? tip.getHelpfulCount() : 0);
        dto.setStatus(tip.getStatus());

        // Catégorie
        Category category = tip.getCategory();
        if (category != null) {
            dto.setCategoryId(category.getIdCategory());
            dto.setCategoryName(category.getName());
            dto.setCategoryIcon(category.getIcon());
        }

        // Auteur
        User author = tip.getAuthor();
        if (author != null) {
            dto.setAuthorId(author.getIdUsers());
            dto.setAuthorUsername(author.getUsername());
            dto.setAuthorBadge(author.getBadge());
        }

        dto.setCreatedAt(tip.getCreatedAt());
        dto.setUpdatedAt(tip.getUpdatedAt());

        return dto;
    }

    public Tip toEntity(
            TipCreateDTO dto,
            Category category,
            Equipment equipment,
            User author,
            String slug
    ) {
        if (dto == null) {
            return null;
        }

        Instant now = Instant.now();

        Tip tip = new Tip();
        tip.setTitle(dto.getTitle() != null ? dto.getTitle().trim() : null);
        tip.setSlug(slug);
        tip.setSummary(dto.getSummary() != null ? dto.getSummary().trim() : null);
        tip.setContent(dto.getContent());
        tip.setCategory(category);
        tip.setEquipment(equipment);
        tip.setAuthor(author);
        tip.setYoutubeUrl(
                dto.getYoutubeUrl() != null && !dto.getYoutubeUrl().isBlank()
                        ? dto.getYoutubeUrl().trim()
                        : null
        );
        tip.setMediaUrls(
                dto.getMediaUrls() != null
                        ? List.copyOf(dto.getMediaUrls())
                        : Collections.emptyList()
        );
        tip.setHelpfulCount(0);
        tip.setCreatedAt(now);
        tip.setUpdatedAt(now);

        return tip;
    }
}