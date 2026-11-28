export interface TipHelpfulResponse {
  idTip: number;
  helpfulCount: number;
  helpfulByCurrentUser: boolean;
}

export interface TipVoteCheckResponse {
  hasVoted: boolean;
}