import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { shiftRepository } from "@/lib/data";
import { cashTransactionsQueryKey } from "./use-cash-transactions";

export const shiftsQueryKey = ["shifts"] as const;
export const currentShiftQueryKey = [...shiftsQueryKey, "current"] as const;

export function useCurrentShift() {
  return useQuery({
    queryKey: currentShiftQueryKey,
    queryFn: () => shiftRepository.getCurrent(),
  });
}

export function useShifts() {
  return useQuery({
    queryKey: shiftsQueryKey,
    queryFn: () => shiftRepository.list(),
  });
}

export function useOpenShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, openingCashAmount }: { userId: string; openingCashAmount: number }) =>
      shiftRepository.open(userId, openingCashAmount),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shiftsQueryKey });
      queryClient.invalidateQueries({ queryKey: cashTransactionsQueryKey });
    },
  });
}

export function useCloseShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      userId,
      closingCashAmount,
    }: {
      id: string;
      userId: string;
      closingCashAmount: number;
    }) => shiftRepository.close(id, userId, closingCashAmount),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shiftsQueryKey }),
  });
}
