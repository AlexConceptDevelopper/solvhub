package com.solvhub.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import com.solvhub.service.ProblemService;

@Component
public class ProblemSlugBackfillRunner {

    private static final Logger log = LoggerFactory.getLogger(ProblemSlugBackfillRunner.class);

    private final ProblemService problemService;

    public ProblemSlugBackfillRunner(ProblemService problemService) {
        this.problemService = problemService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady() {
        int updated = problemService.backfillSlugs();
        if (updated > 0) {
            log.info("Slugs générés rétroactivement pour {} problème(s).", updated);
        }
    }
}