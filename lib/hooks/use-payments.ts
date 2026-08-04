import { useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentRepository } from "@/lib/data";
import type { CreatePaymentInput } from "@/lib/data/payment-repository";
import { ordersQueryKey } from "./use-orders";
import { tablesQueryKey } from "./use-tables";

export const paymentsQueryKey = ["payments"] as const;

export function useCreatePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePaymentInput) => paymentRepository.createPayment(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ordersQueryKey });
      queryClient.invalidateQueries({ queryKey: tablesQueryKey });
      queryClient.invalidateQueries({ queryKey: paymentsQueryKey });
    },
  });
}
