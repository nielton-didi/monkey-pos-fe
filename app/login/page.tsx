"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Delete } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Field, FieldLabel } from "@/components/ui/field";
import { useUsers } from "@/lib/hooks/use-users";
import { useSessionStore } from "@/lib/store/session-store";
import { authRepository } from "@/lib/data";
import { loginAction } from "@/lib/auth/actions";
import type { User } from "@/lib/types";

const PIN_LENGTH = 4;

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function LoginPage() {
  const [mode, setMode] = useState<"staff" | "admin">("staff");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const router = useRouter();
  const { data: users, isLoading } = useUsers();
  const setCurrentUser = useSessionStore((state) => state.setCurrentUser);

  async function completeLogin(user: User) {
    await loginAction(user.id, user.role);
    setCurrentUser(user);
    router.push("/tables");
  }

  async function handlePinDigit(digit: string) {
    if (!selectedUser || submitting) return;
    const next = (pin + digit).slice(0, PIN_LENGTH);
    setPin(next);
    setPinError(false);
    if (next.length !== PIN_LENGTH) return;

    setSubmitting(true);
    const user = await authRepository.verifyPin(selectedUser.id, next);
    if (!user) {
      setPinError(true);
      setPin("");
      setSubmitting(false);
      toast.error("Incorrect PIN");
      return;
    }
    await completeLogin(user);
  }

  function handleBackspace() {
    setPin((prev) => prev.slice(0, -1));
    setPinError(false);
  }

  async function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const user = await authRepository.verifyPassword(email, password);
    if (!user) {
      setSubmitting(false);
      toast.error("Incorrect email or password");
      return;
    }
    await completeLogin(user);
  }

  function resetToPicker() {
    setSelectedUser(null);
    setPin("");
    setPinError(false);
  }

  return (
    <div className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Monkey POS</CardTitle>
          <CardDescription>
            {mode === "staff"
              ? selectedUser
                ? `Enter PIN for ${selectedUser.name}`
                : "Pick your name to continue."
              : "Sign in with your admin email and password."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {mode === "staff" ? (
            selectedUser ? (
              <div className="flex flex-col items-center gap-4">
                <Avatar className="size-12">
                  <AvatarFallback>{initials(selectedUser.name)}</AvatarFallback>
                </Avatar>
                <div className="flex gap-3">
                  {Array.from({ length: PIN_LENGTH }, (_, i) => (
                    <span
                      key={i}
                      className={`size-3 rounded-full border ${
                        i < pin.length ? "bg-foreground" : "bg-transparent"
                      } ${pinError ? "border-destructive" : "border-foreground"}`}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                    <Button
                      key={digit}
                      type="button"
                      variant="outline"
                      className="size-14 text-lg"
                      disabled={submitting}
                      onClick={() => handlePinDigit(digit)}
                    >
                      {digit}
                    </Button>
                  ))}
                  <Button type="button" variant="ghost" className="size-14" onClick={resetToPicker}>
                    Back
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="size-14 text-lg"
                    disabled={submitting}
                    onClick={() => handlePinDigit("0")}
                  >
                    0
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="size-14"
                    disabled={submitting}
                    onClick={handleBackspace}
                    aria-label="Backspace"
                  >
                    <Delete className="size-5" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {isLoading ? (
                  <p className="text-muted-foreground text-sm">Loading staff…</p>
                ) : (
                  users
                    ?.filter((user) => user.isActive)
                    .map((user) => (
                      <Button
                        key={user.id}
                        variant="outline"
                        className="h-auto justify-start gap-2 py-2"
                        onClick={() => setSelectedUser(user)}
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
              </div>
            )
          ) : (
            <form className="flex flex-col gap-4" onSubmit={handleAdminSubmit}>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              <Button type="submit" disabled={submitting}>
                Sign in
              </Button>
            </form>
          )}

          <Button
            type="button"
            variant="link"
            size="sm"
            className="self-center"
            onClick={() => {
              setMode(mode === "staff" ? "admin" : "staff");
              resetToPicker();
            }}
          >
            {mode === "staff" ? "Admin login" : "Back to staff login"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
