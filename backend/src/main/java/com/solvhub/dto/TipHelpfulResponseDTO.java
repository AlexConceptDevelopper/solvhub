package com.solvhub.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TipHelpfulResponseDTO {

    private Integer idTip;
    private Integer helpfulCount;
    private boolean helpfulByCurrentUser;
}