import { useQuery } from "@tanstack/react-query";
import { menuRepository } from "@/lib/data";

export const menuItemsQueryKey = ["menu-items"] as const;
export const addOnsQueryKey = ["add-ons"] as const;

export function useMenuItems() {
  return useQuery({
    queryKey: menuItemsQueryKey,
    queryFn: () => menuRepository.listMenuItems(),
  });
}

export function useAddOns() {
  return useQuery({
    queryKey: addOnsQueryKey,
    queryFn: () => menuRepository.listAddOns(),
  });
}
