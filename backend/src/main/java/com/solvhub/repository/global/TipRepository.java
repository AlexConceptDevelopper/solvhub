package com.solvhub.repository.global;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.solvhub.model.Tip;
import com.solvhub.repository.GenericRepository;

public interface TipRepository extends GenericRepository<Tip, Integer> {

    Optional<Tip> findBySlug(String slug);

    boolean existsBySlug(String slug);

    List<Tip> findByStatusOrderByCreatedAtDesc(String status);

    List<Tip> findByStatusOrderByHelpfulCountDescCreatedAtDesc(String status);

    List<Tip> findByStatusAndCategory_IdCategoryOrderByCreatedAtDesc(String status, Integer categoryId);

    List<Tip> findByStatusAndEquipment_IdEquipmentOrderByCreatedAtDesc(String status, Integer equipmentId);

    List<Tip> findByAuthor_IdUsersOrderByCreatedAtDesc(Integer userId);

    @Query("""
            SELECT t FROM Tip t
            WHERE t.status = :status
              AND (:categoryId IS NULL OR t.category.idCategory = :categoryId)
              AND (:equipmentId IS NULL OR t.equipment.idEquipment = :equipmentId)
              AND (
                :query IS NULL OR :query = '' OR
                LOWER(t.title) LIKE LOWER(CONCAT('%', :query, '%')) OR
                LOWER(t.summary) LIKE LOWER(CONCAT('%', :query, '%')) OR
                LOWER(t.content) LIKE LOWER(CONCAT('%', :query, '%'))
              )
            ORDER BY t.createdAt DESC
            """)
    List<Tip> searchPublishedTips(
            @Param("status") String status,
            @Param("categoryId") Integer categoryId,
            @Param("equipmentId") Integer equipmentId,
            @Param("query") String query
    );
}