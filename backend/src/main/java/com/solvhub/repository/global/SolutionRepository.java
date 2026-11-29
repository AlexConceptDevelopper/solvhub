package com.solvhub.repository.global;

import java.util.List;
import java.util.Optional;

import com.solvhub.model.Solution;
import com.solvhub.model.User;
import com.solvhub.repository.GenericRepository;

public interface SolutionRepository extends GenericRepository<Solution, Integer> {

    List<Solution> findByProblemIdProblem(Integer idProblem);

    long countByUser_IdUsers(Integer idUsers);

    long countByUser(User user);

    List<Solution> findByUser(User user);

    Optional<Solution> findBySlug(String slug);
}
