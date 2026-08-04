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
import { useCreateSupplier, useUpdateSupplier } from "@/lib/hooks/use-suppliers";
import type { Supplier } from "@/lib/types";

const schema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  contactInfo: z.string().trim(),
});

type FormValues = z.infer<typeof schema>;

const emptyValues: FormValues = { name: "", contactInfo: "" };

interface SupplierFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier?: Supplier | null;
}

export function SupplierFormDialog({ open, onOpenChange, supplier }: SupplierFormDialogProps) {
  const mode = supplier ? "edit" : "create";
  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier();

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
    reset(supplier ? { name: supplier.name, contactInfo: supplier.contactInfo } : emptyValues);
  }, [open, supplier, reset]);

  async function onSubmit(values: FormValues) {
    try {
      if (mode === "create") {
        await createSupplier.mutateAsync(values);
        toast.success("Supplier added");
      } else if (supplier) {
        await updateSupplier.mutateAsync({ id: supplier.id, input: values });
        toast.success("Supplier updated");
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
          <DialogTitle>{mode === "create" ? "Add supplier" : `Edit ${supplier?.name}`}</DialogTitle>
          <DialogDescription>Suppliers can be selected when logging a supplier payment.</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input id="name" {...register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="contactInfo">Contact info</FieldLabel>
            <Input id="contactInfo" placeholder="Phone, email, or address" {...register("contactInfo")} />
            <FieldError errors={[errors.contactInfo]} />
          </Field>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {mode === "create" ? "Add supplier" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
