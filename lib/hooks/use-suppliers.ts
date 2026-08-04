import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supplierRepository } from "@/lib/data";
import type { CreateSupplierInput, UpdateSupplierInput } from "@/lib/data/supplier-repository";

export const suppliersQueryKey = ["suppliers"] as const;

export function useSuppliers() {
  return useQuery({
    queryKey: suppliersQueryKey,
    queryFn: () => supplierRepository.list(),
  });
}

export function useCreateSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSupplierInput) => supplierRepository.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: suppliersQueryKey }),
  });
}

export function useUpdateSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateSupplierInput }) =>
      supplierRepository.update(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: suppliersQueryKey }),
  });
}

export function useRemoveSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => supplierRepository.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: suppliersQueryKey }),
  });
}
