package com.solvhub.service;

import java.text.Normalizer;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.solvhub.dto.EquipmentDTO;
import com.solvhub.dto.TipCreateDTO;
import com.solvhub.dto.TipDTO;
import com.solvhub.exception.ResourceNotFoundException;
import com.solvhub.mapper.TipMapper;
import com.solvhub.model.Category;
import com.solvhub.model.Equipment;
import com.solvhub.model.Tip;
import com.solvhub.model.User;
import com.solvhub.repository.global.CategoryRepository;
import com.solvhub.repository.global.EquipmentRepository;
import com.solvhub.repository.global.TipRepository;
import com.solvhub.repository.global.UserRepository;

@Service
@Transactional(readOnly = true)
public class TipService {

    private static final String STATUS_PUBLISHED = "PUBLISHED";
    private static final Pattern NON_LATIN = Pattern.compile("[^\\w-]");
    private static final Pattern WHITESPACE = Pattern.compile("[\\s]+");
    private static final Pattern MULTIPLE_HYPHENS = Pattern.compile("-{2,}");

    private final TipRepository tipRepository;
    private final CategoryRepository categoryRepository;
    private final EquipmentRepository equipmentRepository;
    private final UserRepository userRepository;
    private final EquipmentService equipmentService;
    private final TipMapper tipMapper;

    public TipService(
            TipRepository tipRepository,
            CategoryRepository categoryRepository,
            EquipmentRepository equipmentRepository,
            UserRepository userRepository,
            EquipmentService equipmentService,
            TipMapper tipMapper
    ) {
        this.tipRepository = tipRepository;
        this.categoryRepository = categoryRepository;
        this.equipmentRepository = equipmentRepository;
        this.userRepository = userRepository;
        this.equipmentService = equipmentService;
        this.tipMapper = tipMapper;
    }

    public List<TipDTO> getAllPublishedTips(Integer categoryId, Integer equipmentId, String query, boolean sortByHelpful) {
        String cleanQuery = query != null ? query.trim() : null;

        List<Tip> tips = (categoryId == null && equipmentId == null && (cleanQuery == null || cleanQuery.isEmpty()))
                ? (sortByHelpful
                        ? tipRepository.findByStatusOrderByHelpfulCountDescCreatedAtDesc(STATUS_PUBLISHED)
                        : tipRepository.findByStatusOrderByCreatedAtDesc(STATUS_PUBLISHED))
                : tipRepository.searchPublishedTips(STATUS_PUBLISHED, categoryId, equipmentId, cleanQuery);

        return tips.stream()
                .map(tipMapper::toDTO)
                .toList();
    }

    public TipDTO getTipById(Integer idTip) {
        Tip tip = tipRepository.findById(idTip)
                .orElseThrow(() -> new ResourceNotFoundException("Astuce introuvable avec l'id : " + idTip));
        return tipMapper.toDTO(tip);
    }

    public TipDTO getTipBySlug(String slug) {
        Tip tip = tipRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Astuce introuvable avec le slug : " + slug));
        return tipMapper.toDTO(tip);
    }

    public List<TipDTO> getTipsByUser(Integer userId) {
        return tipRepository.findByAuthor_IdUsersOrderByCreatedAtDesc(userId)
                .stream()
                .map(tipMapper::toDTO)
                .toList();
    }

    @Transactional
    public TipDTO createTip(TipCreateDTO dto) {
        if (dto.getCategoryId() == null) {
            throw new IllegalArgumentException("La catégorie est obligatoire");
        }
        if (dto.getUserId() == null) {
            throw new IllegalArgumentException("L'utilisateur est obligatoire");
        }

        Category category = categoryRepository.findById(dto.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Catégorie introuvable avec l'id : " + dto.getCategoryId()));

        User author = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable avec l'id : " + dto.getUserId()));

        Equipment equipment = resolveEquipmentForCreate(dto, category.getIdCategory());
        String slug = generateUniqueSlug(dto.getTitle());

        Tip tip = tipMapper.toEntity(dto, category, equipment, author, slug);
        Tip saved = tipRepository.save(tip);
        return tipMapper.toDTO(saved);
    }

    @Transactional
    public TipDTO updateTip(Integer idTip, TipCreateDTO dto) {
        Tip tip = tipRepository.findById(idTip)
                .orElseThrow(() -> new ResourceNotFoundException("Astuce introuvable avec l'id : " + idTip));

        assertCanModify(tip);

        Category category = dto.getCategoryId() != null
                ? categoryRepository.findById(dto.getCategoryId())
                        .orElseThrow(() -> new ResourceNotFoundException("Catégorie introuvable avec l'id : " + dto.getCategoryId()))
                : tip.getCategory();

        Equipment equipment = resolveEquipmentForUpdate(dto, category.getIdCategory(), tip.getEquipment());

        if (dto.getTitle() != null && !dto.getTitle().isBlank()) {
            String trimmedTitle = dto.getTitle().trim();
            if (!trimmedTitle.equals(tip.getTitle())) {
                tip.setTitle(trimmedTitle);
                tip.setSlug(generateUniqueSlug(trimmedTitle));
            }
        }
        if (dto.getSummary() != null) {
            tip.setSummary(dto.getSummary().trim());
        }
        if (dto.getContent() != null) {
            tip.setContent(dto.getContent());
        }
        if (dto.getYoutubeUrl() != null) {
            tip.setYoutubeUrl(dto.getYoutubeUrl().isBlank() ? null : dto.getYoutubeUrl().trim());
        }
        if (dto.getMediaUrls() != null) {
            tip.setMediaUrls(List.copyOf(dto.getMediaUrls()));
        }

        tip.setCategory(category);
        tip.setEquipment(equipment);
        tip.setUpdatedAt(Instant.now());

        Tip updated = tipRepository.save(tip);
        return tipMapper.toDTO(updated);
    }

    @Transactional
    public TipDTO markAsHelpful(Integer idTip) {
        Tip tip = tipRepository.findById(idTip)
                .orElseThrow(() -> new ResourceNotFoundException("Astuce introuvable avec l'id : " + idTip));

        int current = tip.getHelpfulCount() != null ? tip.getHelpfulCount() : 0;
        tip.setHelpfulCount(current + 1);
        tip.setUpdatedAt(Instant.now());

        return tipMapper.toDTO(tipRepository.save(tip));
    }

    @Transactional
    public void deleteTip(Integer idTip) {
        Tip tip = tipRepository.findById(idTip)
                .orElseThrow(() -> new ResourceNotFoundException("Astuce introuvable avec l'id : " + idTip));

        assertCanModify(tip);
        tipRepository.delete(tip);
    }

    private void assertCanModify(Tip tip) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            throw new AccessDeniedException("Authentification requise");
        }

        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ADMIN".equals(a.getAuthority()));
        if (isAdmin) {
            return;
        }

        String currentIdentifier = auth.getName();
        User author = tip.getAuthor();
        boolean isAuthor = author != null && (
                (author.getEmail() != null && currentIdentifier.equalsIgnoreCase(author.getEmail()))
                || (author.getUsername() != null && currentIdentifier.equalsIgnoreCase(author.getUsername()))
        );

        if (!isAuthor) {
            throw new AccessDeniedException("Vous ne pouvez modifier ou supprimer que vos propres astuces");
        }
    }

    private Equipment resolveEquipmentForCreate(TipCreateDTO dto, Integer categoryId) {
        if (dto.getEquipmentId() != null) {
            return equipmentRepository.findById(dto.getEquipmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Équipement introuvable avec l'id : " + dto.getEquipmentId()));
        }

        boolean hasBrand = dto.getEquipmentBrand() != null && !dto.getEquipmentBrand().isBlank();
        boolean hasModel = dto.getEquipmentModel() != null && !dto.getEquipmentModel().isBlank();

        if (hasBrand && hasModel) {
            EquipmentDTO equipmentDTO = equipmentService.createEquipment(
                    categoryId,
                    dto.getEquipmentBrand(),
                    dto.getEquipmentModel(),
                    dto.getEquipmentYear()
            );
            return equipmentRepository.findById(equipmentDTO.getIdEquipment())
                    .orElseThrow(() -> new ResourceNotFoundException("Équipement créé introuvable avec l'id : " + equipmentDTO.getIdEquipment()));
        }

        return null;
    }

    private Equipment resolveEquipmentForUpdate(TipCreateDTO dto, Integer categoryId, Equipment currentEquipment) {
        if (dto.getEquipmentId() != null) {
            return equipmentRepository.findById(dto.getEquipmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Équipement introuvable avec l'id : " + dto.getEquipmentId()));
        }

        boolean hasBrand = dto.getEquipmentBrand() != null && !dto.getEquipmentBrand().isBlank();
        boolean hasModel = dto.getEquipmentModel() != null && !dto.getEquipmentModel().isBlank();

        if (hasBrand && hasModel) {
            EquipmentDTO equipmentDTO = equipmentService.createEquipment(
                    categoryId,
                    dto.getEquipmentBrand(),
                    dto.getEquipmentModel(),
                    dto.getEquipmentYear()
            );
            return equipmentRepository.findById(equipmentDTO.getIdEquipment())
                    .orElseThrow(() -> new ResourceNotFoundException("Équipement créé introuvable avec l'id : " + equipmentDTO.getIdEquipment()));
        }

        return currentEquipment;
    }

    private String generateUniqueSlug(String title) {
        String baseSlug = toSlug(title);
        if (baseSlug.isEmpty()) {
            baseSlug = "astuce";
        }

        String candidate = baseSlug;
        int counter = 2;
        while (tipRepository.existsBySlug(candidate)) {
            candidate = baseSlug + "-" + counter;
            counter++;
        }
        return candidate;
    }

    private String toSlug(String input) {
        if (input == null) {
            return "";
        }
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        String noWhitespace = WHITESPACE.matcher(normalized.toLowerCase(Locale.FRENCH)).replaceAll("-");
        String cleaned = NON_LATIN.matcher(noWhitespace).replaceAll("");
        return MULTIPLE_HYPHENS.matcher(cleaned).replaceAll("-").replaceAll("^-|-$", "");
    }
}