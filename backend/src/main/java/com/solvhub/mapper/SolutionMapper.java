package com.solvhub.mapper;

import org.springframework.stereotype.Component;

import com.solvhub.dto.SolutionDTO;
import com.solvhub.model.Solution;

@Component
public class SolutionMapper {

    private final UserMapper userMapper;

    public SolutionMapper(UserMapper userMapper) {
        this.userMapper = userMapper;
    }

    public SolutionDTO toDTO(Solution solution) {
        if (solution == null) {
            return null;
        }

        Double score = null;
        if (solution.getSolutionStats() != null) {
            score = solution.getSolutionStats().getScore();
        }

        Integer problemId = solution.getProblem() != null ? solution.getProblem().getIdProblem() : null;

        SolutionDTO dto = new SolutionDTO();
        dto.setIdSolution(solution.getIdSolution());
        dto.setTitle(solution.getTitle());
        dto.setSteps(solution.getSteps());
        dto.setDifficulty(solution.getDifficulty());
        dto.setTimeMinutes(solution.getTimeMinutes());
        dto.setRiskLevel(solution.getRiskLevel());
        dto.setCreatedAt(solution.getCreatedAt());
        dto.setProblemId(problemId);
        dto.setUser(userMapper.toDTO(solution.getUser()));
        dto.setScore(score);
        dto.setSlug(solution.getSlug());

        return dto;
    }
}