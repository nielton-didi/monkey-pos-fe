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
import { useCreateAddOn, useUpdateAddOn } from "@/lib/hooks/use-menu";
import type { AddOn, MenuCategory } from "@/lib/types";

const categoryLabels: Record<MenuCategory, string> = {
  FOOD: "Food",
  BEVERAGE: "Beverage",
};

const schema = z
  .object({
    category: z.enum(["FOOD", "BEVERAGE"]),
    name: z.string().trim().min(2, "Name is required"),
    price: z.string().min(1, "Price is required"),
    isAvailable: z.boolean(),
  })
  .superRefine((data, ctx) => {
    const parsed = Number(data.price);
    if (Number.isNaN(parsed) || parsed < 0 || !/^\d+(\.\d{1,2})?$/.test(data.price)) {
      ctx.addIssue({ code: "custom", path: ["price"], message: "Enter a valid price, up to 2 decimal places" });
    }
  });

type FormValues = z.infer<typeof schema>;

function emptyValues(category: MenuCategory): FormValues {
  return { category, name: "", price: "", isAvailable: true };
}

interface AddOnFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  addOn?: AddOn | null;
  defaultCategory: MenuCategory;
}

export function AddOnFormDialog({ open, onOpenChange, addOn, defaultCategory }: AddOnFormDialogProps) {
  const mode = addOn ? "edit" : "create";
  const createAddOn = useCreateAddOn();
  const updateAddOn = useUpdateAddOn();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues(defaultCategory),
  });

  useEffect(() => {
    if (!open) return;
    reset(
      addOn
        ? { category: addOn.category, name: addOn.name, price: String(addOn.price), isAvailable: addOn.isAvailable }
        : emptyValues(defaultCategory)
    );
  }, [open, addOn, defaultCategory, reset]);

  async function onSubmit(values: FormValues) {
    try {
      const price = Math.round(Number(values.price) * 100) / 100;
      if (mode === "create") {
        await createAddOn.mutateAsync({ category: values.category, name: values.name, price });
        toast.success("Add-on created");
      } else if (addOn) {
        await updateAddOn.mutateAsync({
          id: addOn.id,
          input: { category: values.category, name: values.name, price, isAvailable: values.isAvailable },
        });
        toast.success("Add-on updated");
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
          <DialogTitle>{mode === "create" ? "Add add-on" : `Edit ${addOn?.name}`}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Add-ons are scoped to a category — any menu item in that category can offer it."
              : "Update this add-on's details and availability."}
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <Field>
            <FieldLabel htmlFor="category">Category</FieldLabel>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(categoryLabels) as MenuCategory[]).map((c) => (
                      <SelectItem key={c} value={c}>
                        {categoryLabels[c]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input id="name" {...register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="price">Price (RM)</FieldLabel>
            <Input id="price" type="number" min="0" step="0.01" placeholder="2.00" {...register("price")} />
            <FieldError errors={[errors.price]} />
          </Field>

          {mode === "edit" && (
            <Field orientation="horizontal">
              <FieldLabel htmlFor="isAvailable">Available</FieldLabel>
              <Controller
                control={control}
                name="isAvailable"
                render={({ field }) => (
                  <Switch id="isAvailable" checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
            </Field>
          )}

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {mode === "create" ? "Create add-on" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
