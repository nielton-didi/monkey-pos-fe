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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useCreateTable, useRenameTable } from "@/lib/hooks/use-tables";
import type { RestaurantTable, TableType } from "@/lib/types";

const typeLabels: Record<TableType, string> = {
  DINE_IN: "Dine-in table",
  TAKEAWAY: "Takeaway",
};

function buildSchema(mode: "create" | "edit") {
  return z.object({
    type: z.enum(["DINE_IN", "TAKEAWAY"]),
    name:
      mode === "edit"
        ? z.string().trim().min(1, "Name is required")
        : z.string().trim().optional().or(z.literal("")),
  });
}

type FormValues = z.infer<ReturnType<typeof buildSchema>>;

const emptyValues: FormValues = { type: "DINE_IN", name: "" };

interface TableFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  table?: RestaurantTable | null;
}

export function TableFormDialog({ open, onOpenChange, table }: TableFormDialogProps) {
  const mode = table ? "edit" : "create";
  const createTable = useCreateTable();
  const renameTable = useRenameTable();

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
    reset(table ? { type: table.type, name: table.name } : emptyValues);
  }, [open, table, reset]);

  async function onSubmit(values: FormValues) {
    try {
      if (mode === "create") {
        await createTable.mutateAsync({ type: values.type, name: values.name || undefined });
        toast.success("Table created");
      } else if (table) {
        await renameTable.mutateAsync({ id: table.id, name: values.name ?? "" });
        toast.success("Table renamed");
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
          <DialogTitle>{mode === "create" ? "Add table" : `Rename ${table?.code}`}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "The table code is auto-generated based on type; you can give it a custom display name."
              : "Update the display name shown on the tables grid. The code stays fixed."}
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          {mode === "create" && (
            <Field>
              <FieldLabel htmlFor="type">Type</FieldLabel>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(typeLabels) as TableType[]).map((t) => (
                        <SelectItem key={t} value={t}>
                          {typeLabels[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          )}

          <Field>
            <FieldLabel htmlFor="name">{mode === "create" ? "Name (optional)" : "Name"}</FieldLabel>
            <Input id="name" placeholder="Defaults to the auto-generated code" {...register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {mode === "create" ? "Create table" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
