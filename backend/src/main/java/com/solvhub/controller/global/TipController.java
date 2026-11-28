package com.solvhub.controller.global;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.solvhub.dto.TipCreateDTO;
import com.solvhub.dto.TipDTO;
import com.solvhub.service.TipService;

@RestController
@RequestMapping("/api/tips")
public class TipController {

    private final TipService tipService;

    public TipController(TipService tipService) {
        this.tipService = tipService;
    }

    @GetMapping
    public ResponseEntity<List<TipDTO>> getTips(
            @RequestParam(required = false) Integer categoryId,
            @RequestParam(required = false) Integer equipmentId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean sortByHelpful
    ) {
        return ResponseEntity.ok(tipService.getAllPublishedTips(categoryId, equipmentId, q, sortByHelpful));
    }

    @GetMapping("/{idTip}")
    public ResponseEntity<TipDTO> getTipById(@PathVariable Integer idTip) {
        return ResponseEntity.ok(tipService.getTipById(idTip));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<TipDTO> getTipBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(tipService.getTipBySlug(slug));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<TipDTO>> getTipsByUser(@PathVariable Integer userId) {
        return ResponseEntity.ok(tipService.getTipsByUser(userId));
    }

    @PostMapping
    public ResponseEntity<TipDTO> createTip(@RequestBody TipCreateDTO dto) {
        TipDTO created = tipService.createTip(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{idTip}")
    public ResponseEntity<TipDTO> updateTip(
            @PathVariable Integer idTip,
            @RequestBody TipCreateDTO dto
    ) {
        return ResponseEntity.ok(tipService.updateTip(idTip, dto));
    }

    @PostMapping("/{idTip}/helpful")
    public ResponseEntity<TipDTO> markAsHelpful(@PathVariable Integer idTip) {
        return ResponseEntity.ok(tipService.markAsHelpful(idTip));
    }

    @DeleteMapping("/{idTip}")
    public ResponseEntity<Void> deleteTip(@PathVariable Integer idTip) {
        tipService.deleteTip(idTip);
        return ResponseEntity.noContent().build();
    }
}