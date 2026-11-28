package com.solvhub.repository.global;

import com.solvhub.model.TipVote;
import com.solvhub.repository.GenericRepository;

import java.util.Optional;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TipVoteRepository extends GenericRepository<TipVote, Integer> {

    @Query("SELECT COUNT(tv) > 0 FROM TipVote tv WHERE tv.user.idUsers = :userId AND tv.tip.idTip = :tipId")
    boolean existsByUserAndTip(@Param("userId") Integer userId, @Param("tipId") Integer tipId);

    @Query("SELECT tv FROM TipVote tv WHERE tv.user.idUsers = :userId AND tv.tip.idTip = :tipId")
    Optional<TipVote> findByUserAndTip(@Param("userId") Integer userId, @Param("tipId") Integer tipId);

    @Query("SELECT COUNT(tv) FROM TipVote tv WHERE tv.tip.idTip = :tipId")
    long countByTip(@Param("tipId") Integer tipId);
}