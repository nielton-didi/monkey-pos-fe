import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cashTransactionRepository } from "@/lib/data";
import type { CreateCashTransactionInput } from "@/lib/data/cash-transaction-repository";

export const cashTransactionsQueryKey = ["cash-transactions"] as const;

export function useCashTransactionsForShift(shiftSessionId: string | null) {
  return useQuery({
    queryKey: [...cashTransactionsQueryKey, "shift", shiftSessionId],
    queryFn: () => cashTransactionRepository.listForShift(shiftSessionId as string),
    enabled: !!shiftSessionId,
  });
}

export function useCreateCashTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCashTransactionInput) => cashTransactionRepository.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cashTransactionsQueryKey }),
  });
}
