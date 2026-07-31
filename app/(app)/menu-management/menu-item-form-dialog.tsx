"use client";

import { useEffect } from "react";
import { useForm, Controller, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { nanoid } from "nanoid";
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
import { useCreateMenuItem, useMenuGroups, useUpdateMenuItem } from "@/lib/hooks/use-menu";
import type { MenuCategory, MenuItem, PricingType } from "@/lib/types";

const categoryLabels: Record<MenuCategory, string> = {
  FOOD: "Food",
  BEVERAGE: "Beverage",
};

const pricingTypeLabels: Record<PricingType, string> = {
  FIXED: "Fixed price",
  VARIABLE: "Variable (entered at order time)",
};

const NO_GROUP = "none";

const variantSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1, "Name is required"),
  priceDelta: z.string().refine((v) => /^-?\d+(\.\d{1,2})?$/.test(v), "Enter a valid amount, up to 2 decimal places"),
});

const schema = z.object({
  category: z.enum(["FOOD", "BEVERAGE"]),
  groupId: z.string(),
  name: z.string().trim().min(2, "Name is required"),
  description: z.string().trim().optional().or(z.literal("")),
  pricingType: z.enum(["FIXED", "VARIABLE"]),
  basePrice: z.string().optional().or(z.literal("")),
  variants: z.array(variantSchema),
  isAvailable: z.boolean(),
}).superRefine((data, ctx) => {
  if (data.pricingType === "FIXED") {
    const parsed = Number(data.basePrice);
    if (!data.basePrice || Number.isNaN(parsed) || parsed <= 0 || !/^\d+(\.\d{1,2})?$/.test(data.basePrice)) {
      ctx.addIssue({
        code: "custom",
        path: ["basePrice"],
        message: "Enter a price greater than 0, up to 2 decimal places",
      });
    }
  }
});

type FormValues = z.infer<typeof schema>;

function emptyValues(category: MenuCategory): FormValues {
  return {
    category,
    groupId: NO_GROUP,
    name: "",
    description: "",
    pricingType: "FIXED",
    basePrice: "",
    variants: [],
    isAvailable: true,
  };
}

interface MenuItemFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: MenuItem | null;
  defaultCategory: MenuCategory;
}

export function MenuItemFormDialog({ open, onOpenChange, item, defaultCategory }: MenuItemFormDialogProps) {
  const mode = item ? "edit" : "create";
  const createMenuItem = useCreateMenuItem();
  const updateMenuItem = useUpdateMenuItem();
  const { data: groups } = useMenuGroups();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues(defaultCategory),
  });

  const { fields: variantFields, append: appendVariant, remove: removeVariant } = useFieldArray({
    control,
    name: "variants",
  });

  const category = useWatch({ control, name: "category" });
  const pricingType = useWatch({ control, name: "pricingType" });
  const groupId = useWatch({ control, name: "groupId" });

  const groupsForCategory = (groups ?? []).filter((g) => g.category === category);

  useEffect(() => {
    if (!open) return;
    reset(
      item
        ? {
            category: item.category,
            groupId: item.groupId ?? NO_GROUP,
            name: item.name,
            description: item.description,
            pricingType: item.pricingType,
            basePrice: item.basePrice != null ? String(item.basePrice) : "",
            variants: item.variants.map((v) => ({ id: v.id, name: v.name, priceDelta: String(v.priceDelta) })),
            isAvailable: item.isAvailable,
          }
        : emptyValues(defaultCategory)
    );
  }, [open, item, defaultCategory, reset]);

  useEffect(() => {
    if (!open || groupId === NO_GROUP) return;
    const stillValid = groupsForCategory.some((g) => g.id === groupId);
    if (!stillValid) setValue("groupId", NO_GROUP);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, open]);

  async function onSubmit(values: FormValues) {
    try {
      const basePrice =
        values.pricingType === "FIXED" ? Math.round(Number(values.basePrice) * 100) / 100 : null;
      const groupIdValue = values.groupId === NO_GROUP ? null : values.groupId;
      const variants = values.variants.map((v) => ({
        id: v.id,
        name: v.name.trim(),
        priceDelta: Math.round(Number(v.priceDelta) * 100) / 100,
      }));
      if (mode === "create") {
        await createMenuItem.mutateAsync({
          category: values.category,
          groupId: groupIdValue,
          name: values.name,
          description: values.description || "",
          pricingType: values.pricingType,
          basePrice,
          variants,
        });
        toast.success("Menu item created");
      } else if (item) {
        await updateMenuItem.mutateAsync({
          id: item.id,
          input: {
            category: values.category,
            groupId: groupIdValue,
            name: values.name,
            description: values.description || "",
            pricingType: values.pricingType,
            basePrice,
            variants,
            isAvailable: values.isAvailable,
          },
        });
        toast.success("Menu item updated");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add menu item" : `Edit ${item?.name}`}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Add a food or beverage item to the menu."
              : "Update this menu item's details, pricing, and availability."}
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
            <FieldLabel htmlFor="groupId">Group (optional)</FieldLabel>
            <Controller
              control={control}
              name="groupId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="groupId" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_GROUP}>No group</SelectItem>
                    {groupsForCategory.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name}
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
            <FieldLabel htmlFor="description">Description (optional)</FieldLabel>
            <Input id="description" {...register("description")} />
          </Field>

          <Field>
            <FieldLabel htmlFor="pricingType">Pricing</FieldLabel>
            <Controller
              control={control}
              name="pricingType"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="pricingType" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(pricingTypeLabels) as PricingType[]).map((p) => (
                      <SelectItem key={p} value={p}>
                        {pricingTypeLabels[p]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          {pricingType === "FIXED" && (
            <Field>
              <FieldLabel htmlFor="basePrice">Base price (RM)</FieldLabel>
              <Input id="basePrice" type="number" min="0" step="0.01" placeholder="10.50" {...register("basePrice")} />
              <FieldError errors={[errors.basePrice]} />
            </Field>
          )}

          <Field>
            <FieldLabel>Variants (optional)</FieldLabel>
            <div className="flex flex-col gap-2">
              {variantFields.map((field, index) => (
                <div key={field.id} className="flex items-start gap-2">
                  <div className="flex-1">
                    <Input placeholder="e.g. Iced, Roasted" {...register(`variants.${index}.name`)} />
                    <FieldError errors={[errors.variants?.[index]?.name]} />
                  </div>
                  <div className="w-28">
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...register(`variants.${index}.priceDelta`)}
                    />
                    <FieldError errors={[errors.variants?.[index]?.priceDelta]} />
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => removeVariant(index)}>
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => appendVariant({ id: `variant_${nanoid(8)}`, name: "", priceDelta: "0" })}
              >
                Add variant
              </Button>
            </div>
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
              {mode === "create" ? "Create item" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
