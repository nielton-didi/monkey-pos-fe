import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { tableRepository } from "@/lib/data";
import type { CreateTableInput } from "@/lib/data/table-repository";

export const tablesQueryKey = ["tables"] as const;

export function useTables() {
  return useQuery({
    queryKey: tablesQueryKey,
    queryFn: () => tableRepository.list(),
  });
}

export function useCreateTable() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTableInput) => tableRepository.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tablesQueryKey }),
  });
}

export function useRenameTable() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => tableRepository.rename(id, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tablesQueryKey }),
  });
}

export function useRemoveTable() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tableRepository.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tablesQueryKey }),
  });
}
