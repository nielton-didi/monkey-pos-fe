import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { menuRepository } from "@/lib/data";
import type {
  CreateAddOnInput,
  CreateMenuGroupInput,
  CreateMenuItemInput,
  UpdateAddOnInput,
  UpdateMenuItemInput,
} from "@/lib/data/menu-repository";

export const menuItemsQueryKey = ["menu-items"] as const;
export const addOnsQueryKey = ["add-ons"] as const;
export const menuGroupsQueryKey = ["menu-groups"] as const;

export function useMenuItems() {
  return useQuery({
    queryKey: menuItemsQueryKey,
    queryFn: () => menuRepository.listMenuItems(),
  });
}

export function useCreateMenuItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMenuItemInput) => menuRepository.createMenuItem(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: menuItemsQueryKey }),
  });
}

export function useUpdateMenuItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateMenuItemInput }) =>
      menuRepository.updateMenuItem(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: menuItemsQueryKey }),
  });
}

export function useRemoveMenuItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => menuRepository.removeMenuItem(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: menuItemsQueryKey }),
  });
}

export function useAddOns() {
  return useQuery({
    queryKey: addOnsQueryKey,
    queryFn: () => menuRepository.listAddOns(),
  });
}

export function useCreateAddOn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAddOnInput) => menuRepository.createAddOn(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: addOnsQueryKey }),
  });
}

export function useUpdateAddOn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateAddOnInput }) =>
      menuRepository.updateAddOn(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: addOnsQueryKey }),
  });
}

export function useRemoveAddOn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => menuRepository.removeAddOn(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: addOnsQueryKey }),
  });
}

export function useMenuGroups() {
  return useQuery({
    queryKey: menuGroupsQueryKey,
    queryFn: () => menuRepository.listGroups(),
  });
}

export function useCreateMenuGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMenuGroupInput) => menuRepository.createGroup(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: menuGroupsQueryKey }),
  });
}

export function useRenameMenuGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => menuRepository.renameGroup(id, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: menuGroupsQueryKey }),
  });
}

export function useRemoveMenuGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => menuRepository.removeGroup(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: menuGroupsQueryKey });
      queryClient.invalidateQueries({ queryKey: menuItemsQueryKey });
    },
  });
}
