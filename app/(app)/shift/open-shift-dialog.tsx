"use client";

import { useState } from "react";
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
import { useOpenShift } from "@/lib/hooks/use-shift";

const MONEY_RE = /^\d+(\.\d{1,2})?$/;

function round2(amount: number): number {
  return Math.round(amount * 100) / 100;
}

interface OpenShiftDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUserId: string;
}

export function OpenShiftDialog({ open, onOpenChange, currentUserId }: OpenShiftDialogProps) {
  const [amountInput, setAmountInput] = useState("0.00");
  const openShift = useOpenShift();

  const valid = MONEY_RE.test(amountInput.trim());

  function handleOpenChange(next: boolean) {
    if (!next) setAmountInput("0.00");
    onOpenChange(next);
  }

  async function handleConfirm() {
    if (!valid) return;
    try {
      await openShift.mutateAsync({ userId: currentUserId, openingCashAmount: round2(Number(amountInput)) });
      toast.success("Shift opened");
      handleOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Open shift</DialogTitle>
          <DialogDescription>
            Count the cash drawer and enter the opening float before taking any orders.
          </DialogDescription>
        </DialogHeader>

        <Field>
          <FieldLabel htmlFor="openingCashAmount">Opening cash amount (RM)</FieldLabel>
          <Input
            id="openingCashAmount"
            type="number"
            min="0"
            step="0.01"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
          />
          <FieldError errors={!valid ? [{ message: "Enter a valid amount" }] : []} />
        </Field>

        <DialogFooter>
          <Button type="button" disabled={!valid || openShift.isPending} onClick={handleConfirm}>
            Open shift
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
