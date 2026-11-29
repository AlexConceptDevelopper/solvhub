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
    public TipHelpfulResponseDTO toggleHelpfulVote(Integer idTip, Integer userId) {
        if (userId == null) {
            throw new ResourceNotFoundException("Utilisateur non authentifié");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));

        Tip tip = tipRepository.findById(idTip)
                .orElseThrow(() -> new ResourceNotFoundException("Astuce introuvable"));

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
                helpfulNow);
    }

    @Transactional(readOnly = true)
    public boolean hasUserVotedHelpful(Integer idTip, Integer userId) {
        if (userId == null) {
            return false;
        }
        return tipVoteRepository.existsByUserAndTip(userId, idTip);
    }
}