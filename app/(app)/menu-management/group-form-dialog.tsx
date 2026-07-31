"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useCreateMenuGroup, useRenameMenuGroup } from "@/lib/hooks/use-menu";
import type { MenuCategory, MenuGroup } from "@/lib/types";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required"),
});

type FormValues = z.infer<typeof schema>;

const emptyValues: FormValues = { name: "" };

interface GroupFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: MenuCategory;
  group?: MenuGroup | null;
}

export function GroupFormDialog({ open, onOpenChange, category, group }: GroupFormDialogProps) {
  const mode = group ? "edit" : "create";
  const createGroup = useCreateMenuGroup();
  const renameGroup = useRenameMenuGroup();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  });

  useEffect(() => {
    if (!open) return;
    reset(group ? { name: group.name } : emptyValues);
  }, [open, group, reset]);

  async function onSubmit(values: FormValues) {
    try {
      if (mode === "create") {
        await createGroup.mutateAsync({ category, name: values.name });
        toast.success("Group created");
      } else if (group) {
        await renameGroup.mutateAsync({ id: group.id, name: values.name });
        toast.success("Group renamed");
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
          <DialogTitle>{mode === "create" ? "Add group" : `Rename ${group?.name}`}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Groups let you organize menu items for browsing, e.g. Rice, Noodle, Pasta."
              : "Update the group's display name."}
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input id="name" {...register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {mode === "create" ? "Create group" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
