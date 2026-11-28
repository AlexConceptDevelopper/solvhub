package com.solvhub.model;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "tip")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Tip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idTip;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Column(length = 320)
    private String summary;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    // Équipement optionnel (un truc & astuce peut être générique à la catégorie)
    @Column(length = 80)
    private String brand;

    @Column(length = 80)
    private String model;

    @Column
    private Integer year;

    // Vidéo YouTube explicative (ID ou URL validée côté service)
    @Column(length = 255)
    private String youtubeUrl;

    // Images / schémas (ex. URLs Cloudinary)
    @ElementCollection
    @CollectionTable(name = "tip_media_urls", joinColumns = @JoinColumn(name = "tip_id"))
    @Column(name = "media_url", length = 500)
    private List<String> mediaUrls = new ArrayList<>();

    @Column(nullable = false)
    private Integer helpfulCount = 0;

    @Column(nullable = false, length = 20)
    private String status = "PUBLISHED";

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User author;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }
}