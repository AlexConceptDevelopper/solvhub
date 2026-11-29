package com.solvhub.service;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.solvhub.dto.CategoryDTO;
import com.solvhub.exception.ResourceNotFoundException;
import com.solvhub.mapper.CategoryMapper;
import com.solvhub.model.Category;
import com.solvhub.repository.global.CategoryRepository;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final CategoryMapper categoryMapper;

    public CategoryService(CategoryRepository categoryRepository, CategoryMapper categoryMapper) {
        this.categoryRepository = categoryRepository;
        this.categoryMapper = categoryMapper;
    }

    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    public List<CategoryDTO> getAllCategoriesWithCount() {
        return categoryRepository.findAllWithProblemCount();
    }

    public CategoryDTO findBySlugDTO(String slug) {
        Category category = categoryRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Catégorie introuvable"));

        return categoryMapper.toDTO(category);
    }

    @Transactional
    public CategoryDTO updateCategory(Integer id, CategoryDTO categoryDTO) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id " + id));

        if (categoryDTO.getName() != null && !categoryDTO.getName().isBlank()) {
            category.setName(categoryDTO.getName());
            category.setSlug(generateUniqueSlug(categoryDTO.getName(), category.getIdCategory()));
        }
        if (categoryDTO.getIcon() != null) {
            category.setIcon(categoryDTO.getIcon());
        }

        Category updatedCategory = categoryRepository.save(category);
        return categoryMapper.toDTO(updatedCategory);
    }

    @Transactional
    public int backfillSlugs() {
        List<Category> categories = categoryRepository.findAll();
        int updatedCount = 0;

        for (Category category : categories) {
            if (category.getSlug() == null || category.getSlug().isBlank()) {
                category.setSlug(generateUniqueSlug(category.getName(), category.getIdCategory()));
                categoryRepository.save(category);
                updatedCount++;
            }
        }

        return updatedCount;
    }

    private String generateUniqueSlug(String name, Integer currentId) {
        String baseSlug = toSlug(name);
        if (baseSlug.isBlank()) {
            baseSlug = "categorie";
        }

        String candidate = baseSlug;
        int counter = 2;

        while (true) {
            Optional<Category> existing = categoryRepository.findBySlug(candidate);
            if (existing.isEmpty() || (currentId != null && existing.get().getIdCategory().equals(currentId))) {
                return candidate;
            }
            candidate = baseSlug + "-" + counter;
            counter++;
        }
    }

    private String toSlug(String input) {
        if (input == null) {
            return "";
        }
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        return normalized
                .toLowerCase(Locale.FRENCH)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
    }
}