"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useUsers } from "@/lib/hooks/use-users";
import { useSessionStore } from "@/lib/store/session-store";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function LoginPage() {
  const router = useRouter();
  const { data: users, isLoading } = useUsers();
  const setCurrentUser = useSessionStore((state) => state.setCurrentUser);

  return (
    <div className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Monkey POS</CardTitle>
          <CardDescription>
            Pick your name to continue. Real PIN entry and admin email/password login ship in Phase 1.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading staff…</p>
          ) : (
            users?.map((user) => (
              <Button
                key={user.id}
                variant="outline"
                className="h-auto justify-start gap-2 py-2"
                onClick={() => {
                  setCurrentUser(user);
                  router.push("/tables");
                }}
              >
                <Avatar className="size-6">
                  <AvatarFallback>{initials(user.name)}</AvatarFallback>
                </Avatar>
                <span className="flex flex-col items-start leading-tight">
                  <span className="text-sm font-medium">{user.name}</span>
                  <span className="text-muted-foreground text-xs">{user.role}</span>
                </span>
              </Button>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
