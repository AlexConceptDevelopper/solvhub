package com.solvhub.service;

import com.solvhub.dto.TipHelpfulResponseDTO;
import com.solvhub.exception.ResourceNotFoundException;
import com.solvhub.model.Tip;
import com.solvhub.model.TipVote;
import com.solvhub.model.User;
import com.solvhub.repository.global.TipRepository;
import com.solvhub.repository.global.TipVoteRepository;
import com.solvhub.repository.global.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TipVoteService {

    private final TipVoteRepository tipVoteRepository;
    private final TipRepository tipRepository;
    private final UserRepository userRepository;

    public TipVoteService(
            TipVoteRepository tipVoteRepository,
            TipRepository tipRepository,
            UserRepository userRepository) {
        this.tipVoteRepository = tipVoteRepository;
        this.tipRepository = tipRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public TipHelpfulResponseDTO toggleHelpfulVote(Integer idTip, String currentUserIdentifier) {
        User user = findUserByIdentifier(currentUserIdentifier);
        Tip tip = tipRepository.findById(idTip)
                .orElseThrow(() -> new ResourceNotFoundException("Astuce introuvable"));

        Integer userId = user.getIdUsers();

        var existingVote = tipVoteRepository.findByUserAndTip(userId, idTip);
        boolean helpfulNow;

        if (existingVote.isPresent()) {
            tipVoteRepository.delete(existingVote.get());
            tipVoteRepository.flush();
            helpfulNow = false;
        } else {
            TipVote vote = new TipVote();
            vote.setUser(user);
            vote.setTip(tip);
            tipVoteRepository.saveAndFlush(vote);
            helpfulNow = true;
        }

        int updatedCount = (int) tipVoteRepository.countByTip(idTip);
        tip.setHelpfulCount(updatedCount);
        Tip savedTip = tipRepository.save(tip);

        return new TipHelpfulResponseDTO(
                savedTip.getIdTip(),
                savedTip.getHelpfulCount(),
                helpfulNow
        );
    }

    @Transactional(readOnly = true)
    public boolean hasUserVotedHelpful(Integer idTip, String currentUserIdentifier) {
        if (currentUserIdentifier == null || currentUserIdentifier.isBlank()) {
            return false;
        }
        User user = findUserByIdentifier(currentUserIdentifier);
        return tipVoteRepository.existsByUserAndTip(user.getIdUsers(), idTip);
    }

    private User findUserByIdentifier(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            throw new ResourceNotFoundException("Utilisateur non authentifié");
        }
        return userRepository.findByEmail(identifier)
                .or(() -> userRepository.findByUsername(identifier))
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
    }
}