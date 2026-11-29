package com.solvhub.service;

import com.solvhub.dto.SolutionCreateDTO;
import com.solvhub.dto.SolutionDTO;
import com.solvhub.exception.ForbiddenException;
import com.solvhub.exception.InvalidDataException;
import com.solvhub.exception.ResourceNotFoundException;
import com.solvhub.mapper.SolutionMapper;
import com.solvhub.model.Problem;
import com.solvhub.model.Solution;
import com.solvhub.model.SolutionStats;
import com.solvhub.model.User;
import com.solvhub.repository.global.SolutionRepository;
import com.solvhub.repository.global.ProblemRepository;
import com.solvhub.repository.global.SolutionStatsRepository;
import com.solvhub.repository.global.UserRepository;
import com.solvhub.security.SecurityUtils;

import jakarta.transaction.Transactional;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class SolutionService {

    private final SolutionRepository repo;
    private final SolutionMapper mapper;
    private final ProblemRepository problemRepository;
    private final SolutionStatsRepository solutionStatsRepository;
    private final UserRepository userRepository;
    private final SecurityUtils securityUtils;
    private final EmailService emailService;
    private final SolutionMediaService solutionMediaService;

    public SolutionService(
            SolutionRepository repo,
            SolutionMapper mapper,
            ProblemRepository problemRepository,
            SolutionStatsRepository solutionStatsRepository,
            UserRepository userRepository,
            SecurityUtils securityUtils,
            EmailService emailService,
            SolutionMediaService solutionMediaService) {

        this.repo = repo;
        this.mapper = mapper;
        this.problemRepository = problemRepository;
        this.solutionStatsRepository = solutionStatsRepository;
        this.userRepository = userRepository;
        this.securityUtils = securityUtils;
        this.emailService = emailService;
        this.solutionMediaService = solutionMediaService;
    }

    public List<Solution> findAll() {
        return repo.findAll();
    }

    public Solution save(Solution solution) {
        return repo.save(solution);
    }

    @Transactional
    public List<SolutionDTO> findAllDTO() {
        return repo.findAll()
                .stream()
                .map(mapper::toDTO)
                .toList();
    }

    @Transactional
    public SolutionDTO findByIdDTO(Integer id) {
        Solution solution = repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Solution introuvable"));

        return mapper.toDTO(solution);
    }

    @Transactional
    public SolutionDTO findBySlugDTO(String slug) {
        Solution solution = repo.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Solution introuvable"));

        return mapper.toDTO(solution);
    }

    @Transactional
    public SolutionDTO createSolution(SolutionCreateDTO dto, List<MultipartFile> images, String videoUrl) {

        Problem problem = problemRepository.findById(dto.getProblemId())
                .orElseThrow(() -> new ResourceNotFoundException("Problème introuvable"));

        Authentication authentication = securityUtils.getCurrentAuthentication();

        if (authentication == null || !(authentication.getPrincipal() instanceof User)) {
            throw new ResourceNotFoundException("Utilisateur connecté introuvable");
        }

        User user = (User) authentication.getPrincipal();

        Solution solution = new Solution();

        solution.setTitle(dto.getTitle());
        solution.setSteps(dto.getSteps());
        solution.setDifficulty(dto.getDifficulty());
        solution.setTimeMinutes(dto.getTimeMinutes());
        solution.setRiskLevel(dto.getRiskLevel());
        solution.setProblem(problem);
        solution.setUser(user);
        solution.setSlug(generateUniqueSlug(dto.getTitle(), null));

        Solution saved = repo.save(solution);

        if (images != null && !images.isEmpty()) {
            for (MultipartFile image : images) {
                if (!image.isEmpty()) {
                    try {
                        solutionMediaService.uploadAndSaveMedia(image, saved);
                    } catch (IOException e) {
                        throw new InvalidDataException("Erreur lors de l'upload de l'image : " + e.getMessage());
                    }
                }
            }
        }

        if (videoUrl != null && !videoUrl.trim().isEmpty()) {
            solutionMediaService.saveVideoUrl(videoUrl, saved);
        }

        SolutionStats stats = new SolutionStats();
        stats.setSolution(saved);
        solutionStatsRepository.save(stats);

        long totalSolutions = repo.countByUser(user);

        String newBadge;
        if (totalSolutions >= 100) {
            newBadge = "🏆 Maître SolvHub";
        } else if (totalSolutions >= 50) {
            newBadge = "🧠 Expert";
        } else if (totalSolutions >= 10) {
            newBadge = "💡 Résolveur";
        } else {
            newBadge = "⚡ Actif";
        }

        if (!newBadge.equals(user.getBadge())) {
            user.setBadge(newBadge);
            userRepository.save(user);
        }

        User problemOwner = problem.getUser();

        if (problemOwner != null) {
            boolean isNotSelf = !problemOwner.getIdUsers().equals(user.getIdUsers());

            if (isNotSelf && Boolean.TRUE.equals(problemOwner.getEmailNotificationsEnabled())) {
                emailService.sendNewSolutionNotification(
                        problemOwner.getEmail(),
                        problemOwner.getUsername(),
                        problem.getTitle(),
                        problem.getIdProblem());
            }
        }

        return mapper.toDTO(saved);
    }

    @Transactional
    public void delete(Integer id) {
        Solution solution = repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Solution introuvable pour suppression"));

        String ownerEmail = solution.getUser() != null ? solution.getUser().getEmail() : null;
        String ownerUsername = solution.getUser() != null ? solution.getUser().getUsername() : null;

        if (!securityUtils.isOwnerOrAdmin(ownerEmail, ownerUsername)) {
            throw new ForbiddenException("Vous n'avez pas les droits pour supprimer cette solution.");
        }

        solutionStatsRepository.deleteBySolution(solution);
        repo.delete(solution);
    }

    @Transactional
    public SolutionDTO updateSolution(Integer id, SolutionDTO dto) {
        Solution solution = repo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Solution introuvable pour mise à jour"));

        String ownerEmail = solution.getUser() != null ? solution.getUser().getEmail() : null;
        String ownerUsername = solution.getUser() != null ? solution.getUser().getUsername() : null;

        if (!securityUtils.isOwnerOrAdmin(ownerEmail, ownerUsername)) {
            throw new InvalidDataException("Action non autorisée : vous ne pouvez modifier que vos propres solutions.");
        }

        if (dto.getTitle() != null && !dto.getTitle().isBlank()) {
            solution.setTitle(dto.getTitle());
            solution.setSlug(generateUniqueSlug(dto.getTitle(), solution.getIdSolution()));
        }
        solution.setSteps(dto.getSteps());
        solution.setDifficulty(dto.getDifficulty());
        solution.setTimeMinutes(dto.getTimeMinutes());
        solution.setRiskLevel(dto.getRiskLevel());

        Solution updated = repo.save(solution);
        return mapper.toDTO(updated);
    }

    @Transactional
    public List<SolutionDTO> getSolutionsByUser(Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));

        return repo.findByUser(user)
                .stream()
                .map(mapper::toDTO)
                .toList();
    }

    @Transactional
    public int backfillSlugs() {
        List<Solution> solutions = repo.findAll();
        int updatedCount = 0;

        for (Solution solution : solutions) {
            if (solution.getSlug() == null || solution.getSlug().isBlank()) {
                solution.setSlug(generateUniqueSlug(solution.getTitle(), solution.getIdSolution()));
                repo.save(solution);
                updatedCount++;
            }
        }

        return updatedCount;
    }

    private String generateUniqueSlug(String title, Integer currentId) {
        String baseSlug = toSlug(title);
        if (baseSlug.isBlank()) {
            baseSlug = "solution";
        }

        String candidate = baseSlug;
        int counter = 2;

        while (true) {
            Optional<Solution> existing = repo.findBySlug(candidate);
            if (existing.isEmpty() || (currentId != null && existing.get().getIdSolution().equals(currentId))) {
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