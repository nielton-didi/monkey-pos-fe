"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useCreateUser, useUpdateUser } from "@/lib/hooks/use-users";
import type { Role, User } from "@/lib/types";

const roleLabels: Record<Role, string> = {
  OWNER_ADMIN: "Owner / Admin",
  MANAGER: "Manager",
  CASHIER: "Cashier",
};

function buildSchema(mode: "create" | "edit") {
  return z
    .object({
      name: z.string().trim().min(2, "Name is required"),
      username: z
        .string()
        .trim()
        .min(3, "Username must be at least 3 characters")
        .regex(/^[a-zA-Z0-9._-]+$/, "Only letters, numbers, dots, underscores, and hyphens"),
      email: z.string().trim().optional().or(z.literal("")),
      role: z.enum(["OWNER_ADMIN", "MANAGER", "CASHIER"]),
      password: z.string().optional().or(z.literal("")),
      isActive: z.boolean(),
    })
    .superRefine((data, ctx) => {
      if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        ctx.addIssue({ code: "custom", path: ["email"], message: "Enter a valid email" });
      }

      if (mode === "create" && !data.password) {
        ctx.addIssue({ code: "custom", path: ["password"], message: "Password is required" });
      } else if (data.password && data.password.length < 6) {
        ctx.addIssue({
          code: "custom",
          path: ["password"],
          message: "Password must be at least 6 characters",
        });
      }
    });
}

type FormValues = z.infer<ReturnType<typeof buildSchema>>;

const emptyValues: FormValues = {
  name: "",
  username: "",
  email: "",
  role: "CASHIER",
  password: "",
  isActive: true,
};

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: User | null;
}

export function UserFormDialog({ open, onOpenChange, user }: UserFormDialogProps) {
  const mode = user ? "edit" : "create";
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(buildSchema(mode)),
    defaultValues: emptyValues,
  });

  useEffect(() => {
    if (!open) return;
    reset(
      user
        ? {
            name: user.name,
            username: user.username,
            email: user.email ?? "",
            role: user.role,
            password: "",
            isActive: user.isActive,
          }
        : emptyValues
    );
  }, [open, user, reset]);

  async function onSubmit(values: FormValues) {
    try {
      if (mode === "create") {
        await createUser.mutateAsync({
          name: values.name,
          username: values.username,
          email: values.email || null,
          // Required by the schema's superRefine in create mode.
          password: values.password ?? "",
          role: values.role,
        });
        toast.success("User created");
      } else if (user) {
        await updateUser.mutateAsync({
          id: user.id,
          input: {
            name: values.name,
            username: values.username,
            email: values.email || null,
            role: values.role,
            isActive: values.isActive,
            ...(values.password ? { password: values.password } : {}),
          },
        });
        toast.success("User updated");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add user" : `Edit ${user?.name}`}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Create a staff account and assign their role and login credentials."
              : "Update account details. Leave password blank to keep the current one."}
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input id="name" {...register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="username">Username</FieldLabel>
            <Input id="username" autoComplete="off" {...register("username")} />
            <FieldError errors={[errors.username]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="role">Role</FieldLabel>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="role" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(roleLabels) as Role[]).map((r) => (
                      <SelectItem key={r} value={r}>
                        {roleLabels[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="email">Email (optional)</FieldLabel>
            <Input id="email" type="email" {...register("email")} />
            <FieldError errors={[errors.email]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="password">
              Password{mode === "edit" ? " (leave blank to keep current)" : ""}
            </FieldLabel>
            <Input id="password" type="password" autoComplete="new-password" {...register("password")} />
            <FieldError errors={[errors.password]} />
          </Field>

          {mode === "edit" && (
            <Field orientation="horizontal">
              <FieldLabel htmlFor="isActive">Active</FieldLabel>
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <Switch id="isActive" checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
            </Field>
          )}

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {mode === "create" ? "Create user" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
