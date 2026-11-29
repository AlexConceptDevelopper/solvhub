package com.solvhub.repository.global;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import com.solvhub.model.Problem;
import com.solvhub.repository.GenericRepository;

public interface ProblemRepository extends GenericRepository<Problem, Integer> {

    @Query("SELECT p FROM Problem p " +
            "LEFT JOIN Solution s ON s.problem.idProblem = p.idProblem " +
            "LEFT JOIN Vote v ON v.solution.idSolution = s.idSolution " +
            "GROUP BY p " +
            "ORDER BY COUNT(v) DESC, p.createdAt DESC")
    List<Problem> findPopularProblems(Pageable pageable);

    List<Problem> findByUserIdUsers(Integer userId);

    @Query("SELECT s.problem.idProblem, COUNT(s) FROM Solution s GROUP BY s.problem.idProblem")
    List<Object[]> countSolutionsPerProblem();

    Optional<Problem> findBySlug(String slug);

    boolean existsBySlug(String slug);
}