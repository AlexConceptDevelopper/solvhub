package com.solvhub.controller.global;

import com.solvhub.dto.TipHelpfulResponseDTO;
import com.solvhub.model.User;
import com.solvhub.service.TipVoteService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tips/{idTip}/vote")
public class TipVoteController {

    private final TipVoteService tipVoteService;

    public TipVoteController(TipVoteService tipVoteService) {
        this.tipVoteService = tipVoteService;
    }

    @PostMapping
    public ResponseEntity<TipHelpfulResponseDTO> toggleHelpful(
            @PathVariable Integer idTip,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        TipHelpfulResponseDTO response = tipVoteService.toggleHelpfulVote(idTip, currentUser.getIdUsers());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/check")
    public ResponseEntity<Boolean> checkHelpful(
            @PathVariable Integer idTip,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.ok(false);
        }
        return ResponseEntity.ok(tipVoteService.hasUserVotedHelpful(idTip, currentUser.getIdUsers()));
    }
}