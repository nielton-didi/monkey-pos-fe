import { useQuery } from "@tanstack/react-query";
import { tableRepository } from "@/lib/data";

export const tablesQueryKey = ["tables"] as const;

export function useTables() {
  return useQuery({
    queryKey: tablesQueryKey,
    queryFn: () => tableRepository.list(),
  });
}
