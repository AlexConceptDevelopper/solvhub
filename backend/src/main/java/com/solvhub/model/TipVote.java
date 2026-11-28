package com.solvhub.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(
    name = "tip_votes",
    uniqueConstraints = @UniqueConstraint(columnNames = { "id_users", "id_tip" })
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TipVote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idTipVote;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = Instant.now();
    }

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_users", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_tip", nullable = false)
    private Tip tip;
}