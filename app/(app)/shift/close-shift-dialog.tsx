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
import { useCloseShift } from "@/lib/hooks/use-shift";
import type { ShiftSession } from "@/lib/types";

const MONEY_RE = /^\d+(\.\d{1,2})?$/;

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(amount);
}

function round2(amount: number): number {
  return Math.round(amount * 100) / 100;
}

interface CloseShiftDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shift: ShiftSession;
  expectedCashAmount: number;
  currentUserId: string;
  onClosed: () => void;
}

export function CloseShiftDialog({
  open,
  onOpenChange,
  shift,
  expectedCashAmount,
  currentUserId,
  onClosed,
}: CloseShiftDialogProps) {
  const [amountInput, setAmountInput] = useState("");
  const closeShift = useCloseShift();

  const valid = MONEY_RE.test(amountInput.trim());
  const closingCashAmount = valid ? round2(Number(amountInput)) : null;
  const variance = closingCashAmount !== null ? round2(closingCashAmount - expectedCashAmount) : null;

  function handleOpenChange(next: boolean) {
    if (!next) setAmountInput("");
    onOpenChange(next);
  }

  async function handleConfirm() {
    if (closingCashAmount === null) return;
    try {
      await closeShift.mutateAsync({ id: shift.id, userId: currentUserId, closingCashAmount });
      toast.success("Shift closed");
      handleOpenChange(false);
      onClosed();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Close shift</DialogTitle>
          <DialogDescription>Count the cash drawer and enter the actual closing amount.</DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between text-sm font-medium">
          <span>Expected cash</span>
          <span>{formatPrice(expectedCashAmount)}</span>
        </div>

        <Field>
          <FieldLabel htmlFor="closingCashAmount">Actual closing cash (RM)</FieldLabel>
          <Input
            id="closingCashAmount"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
          />
          <FieldError
            errors={amountInput.trim() !== "" && !valid ? [{ message: "Enter a valid amount" }] : []}
          />
        </Field>

        {variance !== null && (
          <div className="flex items-center justify-between border-t pt-3 text-sm font-medium">
            <span>Variance</span>
            <span
              className={
                variance === 0
                  ? "text-muted-foreground"
                  : variance > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-destructive"
              }
            >
              {variance === 0 ? "Balanced" : variance > 0 ? `+${formatPrice(variance)} over` : `${formatPrice(variance)} short`}
            </span>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="destructive" disabled={!valid || closeShift.isPending} onClick={handleConfirm}>
            Close shift
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
