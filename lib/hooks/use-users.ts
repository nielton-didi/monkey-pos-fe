import { useQuery } from "@tanstack/react-query";
import { userRepository } from "@/lib/data";

export const usersQueryKey = ["users"] as const;

export function useUsers() {
  return useQuery({
    queryKey: usersQueryKey,
    queryFn: () => userRepository.list(),
  });
}
