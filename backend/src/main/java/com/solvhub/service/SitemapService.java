package com.solvhub.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.solvhub.dto.TipDTO;
import com.solvhub.repository.global.CategoryRepository;
import com.solvhub.repository.global.ProblemRepository;
import com.solvhub.repository.global.SolutionRepository;

@Service
public class SitemapService {

    private static final String SITE_URL = "https://www.solvhub.fr";
    private static final DateTimeFormatter ISO_DATE =
            DateTimeFormatter.ofPattern("yyyy-MM-dd").withZone(ZoneOffset.UTC);

    private final TipService tipService;
    private final CategoryRepository categoryRepository;
    private final ProblemRepository problemRepository;
    private final SolutionRepository solutionRepository;

    public SitemapService(
            TipService tipService,
            CategoryRepository categoryRepository,
            ProblemRepository problemRepository,
            SolutionRepository solutionRepository
    ) {
        this.tipService = tipService;
        this.categoryRepository = categoryRepository;
        this.problemRepository = problemRepository;
        this.solutionRepository = solutionRepository;
    }

    private record SitemapEntry(String lastMod, String changeFreq, String priority) {}

    @Transactional(readOnly = true)
    public String generateSitemapXml() {
        Map<String, SitemapEntry> urls = new LinkedHashMap<>();

        // 1. Routes statiques publiques
        urls.putIfAbsent(SITE_URL + "/", new SitemapEntry(null, "daily", "1.0"));
        urls.putIfAbsent(SITE_URL + "/problems", new SitemapEntry(null, "daily", "0.9"));
        urls.putIfAbsent(SITE_URL + "/tips", new SitemapEntry(null, "daily", "0.9"));
        urls.putIfAbsent(SITE_URL + "/categories", new SitemapEntry(null, "weekly", "0.8"));
        urls.putIfAbsent(SITE_URL + "/ranking", new SitemapEntry(null, "daily", "0.6"));
        urls.putIfAbsent(SITE_URL + "/ranking/solutions", new SitemapEntry(null, "daily", "0.6"));
        urls.putIfAbsent(SITE_URL + "/ranking/contributors", new SitemapEntry(null, "daily", "0.6"));
        urls.putIfAbsent(SITE_URL + "/ranking/problems", new SitemapEntry(null, "daily", "0.6"));
        urls.putIfAbsent(SITE_URL + "/legal", new SitemapEntry(null, "monthly", "0.3"));
        urls.putIfAbsent(SITE_URL + "/cgu", new SitemapEntry(null, "monthly", "0.3"));
        urls.putIfAbsent(SITE_URL + "/privacy", new SitemapEntry(null, "monthly", "0.3"));

        // 2. Catégories dynamiques -> slug si dispo, sinon idCategory
        categoryRepository.findAll().forEach(category -> {
            String segment = slugOrId(category, category.getIdCategory());
            urls.putIfAbsent(SITE_URL + "/categories/" + segment, new SitemapEntry(null, "weekly", "0.7"));
        });

        // 3. Problèmes dynamiques -> slug si dispo, sinon idProblem
        problemRepository.findAll().forEach(problem -> {
            String segment = slugOrId(problem, problem.getIdProblem());
            String lastMod = extractLastMod(problem);
            urls.putIfAbsent(SITE_URL + "/problem/" + segment, new SitemapEntry(lastMod, "weekly", "0.8"));
        });

        // 4. Solutions dynamiques -> slug si dispo, sinon idSolution
        solutionRepository.findAll().forEach(solution -> {
            String segment = slugOrId(solution, solution.getIdSolution());
            String lastMod = extractLastMod(solution);
            urls.putIfAbsent(SITE_URL + "/solution/" + segment, new SitemapEntry(lastMod, "weekly", "0.7"));
        });

        // 5. Trucs & Astuces (Tips) dynamiques -> slug
        for (TipDTO tip : tipService.getAllPublishedTips(null, null, null, false)) {
            if (tip.getSlug() == null || tip.getSlug().isBlank()) {
                continue;
            }
            String path = "/tips/" + tip.getSlug();
            String lastMod = formatDateValue(tip.getUpdatedAt() != null ? tip.getUpdatedAt() : tip.getCreatedAt());
            urls.putIfAbsent(SITE_URL + path, new SitemapEntry(lastMod, "weekly", "0.8"));
        }

        StringBuilder xml = new StringBuilder();
        xml.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        xml.append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");

        for (Map.Entry<String, SitemapEntry> entry : urls.entrySet()) {
            SitemapEntry meta = entry.getValue();
            xml.append("  <url>\n");
            xml.append("    <loc>").append(escapeXml(entry.getKey())).append("</loc>\n");
            if (meta.lastMod() != null) {
                xml.append("    <lastmod>").append(meta.lastMod()).append("</lastmod>\n");
            }
            xml.append("    <changefreq>").append(meta.changeFreq()).append("</changefreq>\n");
            xml.append("    <priority>").append(meta.priority()).append("</priority>\n");
            xml.append("  </url>\n");
        }

        xml.append("</urlset>\n");
        return xml.toString();
    }

    private String slugOrId(Object entity, Object fallbackId) {
        try {
            var method = entity.getClass().getMethod("getSlug");
            Object slug = method.invoke(entity);
            if (slug != null && !slug.toString().isBlank()) {
                return slug.toString();
            }
        } catch (ReflectiveOperationException ignored) {
        }
        return String.valueOf(fallbackId);
    }

    private String extractLastMod(Object entity) {
        try {
            var updatedMethod = entity.getClass().getMethod("getUpdatedAt");
            Object val = updatedMethod.invoke(entity);
            if (val != null) {
                return formatDateValue(val);
            }
        } catch (ReflectiveOperationException ignored) {
        }

        try {
            var createdMethod = entity.getClass().getMethod("getCreatedAt");
            Object val = createdMethod.invoke(entity);
            if (val != null) {
                return formatDateValue(val);
            }
        } catch (ReflectiveOperationException ignored) {
        }

        return null;
    }

    private String formatDateValue(Object dateValue) {
        if (dateValue instanceof Instant instant) {
            return ISO_DATE.format(instant);
        }
        if (dateValue instanceof LocalDateTime ldt) {
            return ISO_DATE.format(ldt.toInstant(ZoneOffset.UTC));
        }
        if (dateValue instanceof LocalDate ld) {
            return ld.format(DateTimeFormatter.ISO_LOCAL_DATE);
        }
        return null;
    }

    private String escapeXml(String value) {
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}