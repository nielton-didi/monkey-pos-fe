"use client";

import { useState } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import type { ConfiguredOrderLine } from "@/lib/store/order-draft-store";
import type { AddOn, MenuItem } from "@/lib/types";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(amount);
}

const PRICE_REGEX = /^\d+(\.\d{1,2})?$/;

export interface MenuItemDetailInitial {
  variantId: string | null;
  manualPrice: string;
  selectedAddOnIds: string[];
  quantity: number;
}

interface MenuItemDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: MenuItem | null;
  addOns: AddOn[];
  initial?: MenuItemDetailInitial;
  confirmLabel?: string;
  onConfirm: (line: ConfiguredOrderLine) => void;
}

export function MenuItemDetailDialog({
  open,
  onOpenChange,
  item,
  addOns,
  initial,
  confirmLabel = "Add to cart",
  onConfirm,
}: MenuItemDetailDialogProps) {
  // Remounted per open via a `key` on the parent, so lazy initializers below are
  // enough to seed/reset state for each item — no reset effect needed.
  const [variantId, setVariantId] = useState<string>(() => initial?.variantId ?? item?.variants[0]?.id ?? "");
  const [manualPrice, setManualPrice] = useState(() => initial?.manualPrice ?? "");
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>(() => initial?.selectedAddOnIds ?? []);
  const [quantity, setQuantity] = useState(() => initial?.quantity ?? 1);

  if (!item) return null;

  const availableAddOns = addOns.filter((addOn) => addOn.category === item.category && addOn.isAvailable);
  const variant = item.variants.find((v) => v.id === variantId);
  const variantDelta = variant?.priceDelta ?? 0;

  const manualPriceValid = PRICE_REGEX.test(manualPrice) && Number(manualPrice) > 0;
  const basePrice = item.pricingType === "FIXED" ? (item.basePrice ?? 0) : manualPriceValid ? Number(manualPrice) : 0;
  const unitPrice = Math.round((basePrice + variantDelta) * 100) / 100;

  const selectedAddOns = availableAddOns.filter((addOn) => selectedAddOnIds.includes(addOn.id));
  const addOnsTotal = selectedAddOns.reduce((sum, addOn) => sum + addOn.price, 0);
  const lineTotal = Math.round((unitPrice + addOnsTotal) * quantity * 100) / 100;

  const canConfirm = item.pricingType === "FIXED" || manualPriceValid;

  function toggleAddOn(addOnId: string) {
    setSelectedAddOnIds((current) =>
      current.includes(addOnId) ? current.filter((id) => id !== addOnId) : [...current, addOnId]
    );
  }

  function handleConfirm() {
    if (!item || !canConfirm) return;
    onConfirm({
      menuItemId: item.id,
      nameSnapshot: item.name,
      variantId: variant?.id ?? null,
      variantNameSnapshot: variant?.name ?? null,
      unitPriceSnapshot: unitPrice,
      quantity,
      addOns: selectedAddOns.map((addOn) => ({
        addOnId: addOn.id,
        nameSnapshot: addOn.name,
        priceSnapshot: addOn.price,
      })),
      lineTotal,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item.name}</DialogTitle>
          {item.description && <DialogDescription>{item.description}</DialogDescription>}
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {item.variants.length > 0 && (
            <Field>
              <FieldLabel htmlFor="variant">Variant</FieldLabel>
              <Select value={variantId} onValueChange={(value) => setVariantId(value ?? "")}>
                <SelectTrigger id="variant" className="w-full">
                  <SelectValue>
                    {(value: string) => item.variants.find((v) => v.id === value)?.name ?? ""}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {item.variants.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                      {v.priceDelta !== 0 ? ` (${v.priceDelta > 0 ? "+" : ""}${formatPrice(v.priceDelta)})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}

          {item.pricingType === "VARIABLE" && (
            <Field>
              <FieldLabel htmlFor="manualPrice">Price (RM)</FieldLabel>
              <Input
                id="manualPrice"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={manualPrice}
                onChange={(e) => setManualPrice(e.target.value)}
              />
              <FieldError errors={manualPrice && !manualPriceValid ? [{ message: "Enter a price greater than 0" }] : []} />
            </Field>
          )}

          {availableAddOns.length > 0 && (
            <Field>
              <FieldLabel>Add-ons</FieldLabel>
              <div className="flex flex-col gap-2">
                {availableAddOns.map((addOn) => (
                  <label key={addOn.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedAddOnIds.includes(addOn.id)}
                        onCheckedChange={() => toggleAddOn(addOn.id)}
                      />
                      {addOn.name}
                    </span>
                    <span className="text-muted-foreground">{formatPrice(addOn.price)}</span>
                  </label>
                ))}
              </div>
            </Field>
          )}

          <Field orientation="horizontal">
            <FieldLabel>Quantity</FieldLabel>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                -
              </Button>
              <span className="w-6 text-center text-sm">{quantity}</span>
              <Button type="button" variant="outline" size="icon-sm" onClick={() => setQuantity((q) => q + 1)}>
                +
              </Button>
            </div>
          </Field>

          <div className="flex items-center justify-between border-t pt-3 text-sm font-medium">
            <span>Line total</span>
            <span>{formatPrice(lineTotal)}</span>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" disabled={!canConfirm} onClick={handleConfirm}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
