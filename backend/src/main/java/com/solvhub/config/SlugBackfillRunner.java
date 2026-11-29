package com.solvhub.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import com.solvhub.service.CategoryService;
import com.solvhub.service.ProblemService;
import com.solvhub.service.SolutionService;

@Component
public class SlugBackfillRunner {

    private static final Logger log = LoggerFactory.getLogger(SlugBackfillRunner.class);

    private final ProblemService problemService;
    private final SolutionService solutionService;
    private final CategoryService categoryService;

    public SlugBackfillRunner(
            ProblemService problemService,
            SolutionService solutionService,
            CategoryService categoryService) {
        this.problemService = problemService;
        this.solutionService = solutionService;
        this.categoryService = categoryService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady() {
        int updatedProblems = problemService.backfillSlugs();
        if (updatedProblems > 0) {
            log.info("Slugs générés rétroactivement pour {} problème(s).", updatedProblems);
        }

        int updatedSolutions = solutionService.backfillSlugs();
        if (updatedSolutions > 0) {
            log.info("Slugs générés rétroactivement pour {} solution(s).", updatedSolutions);
        }

        int updatedCategories = categoryService.backfillSlugs();
        if (updatedCategories > 0) {
            log.info("Slugs générés rétroactivement pour {} catégorie(s).", updatedCategories);
        }
    }
}