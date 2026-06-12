export interface PaginationDTO {
  page: number;
  limit: number;
}

export interface PaginatedResultDTO<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
