import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orderRepository } from "@/lib/data";
import type {
  AddOrderItemInput,
  CancelOrderInput,
  CreateOrderInput,
  RemoveOrderItemInput,
  UpdateOrderItemInput,
} from "@/lib/data/order-repository";
import { tablesQueryKey } from "./use-tables";

export const ordersQueryKey = ["orders"] as const;

export function useOrders() {
  return useQuery({
    queryKey: ordersQueryKey,
    queryFn: () => orderRepository.list(),
  });
}

export function useActiveOrderForTable(tableId: string | null) {
  return useQuery({
    queryKey: [...ordersQueryKey, "active", tableId],
    queryFn: () => orderRepository.getActiveByTableId(tableId!).then((order) => order ?? null),
    enabled: !!tableId,
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => orderRepository.createOrder(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ordersQueryKey });
      queryClient.invalidateQueries({ queryKey: tablesQueryKey });
    },
  });
}

export function useAddOrderItems() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, items }: { orderId: string; items: AddOrderItemInput[] }) =>
      orderRepository.addItems(orderId, items),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ordersQueryKey }),
  });
}

export function useRemoveOrderItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      itemId,
      input,
    }: {
      orderId: string;
      itemId: string;
      input: RemoveOrderItemInput;
    }) => orderRepository.removeItem(orderId, itemId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ordersQueryKey }),
  });
}

export function useUpdateOrderItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      itemId,
      input,
    }: {
      orderId: string;
      itemId: string;
      input: UpdateOrderItemInput;
    }) => orderRepository.updateItem(orderId, itemId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ordersQueryKey }),
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, input }: { orderId: string; input: CancelOrderInput }) =>
      orderRepository.cancelOrder(orderId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ordersQueryKey });
      queryClient.invalidateQueries({ queryKey: tablesQueryKey });
    },
  });
}
