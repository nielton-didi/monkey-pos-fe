"use client";

import { useEffect } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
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
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useCreateCashTransaction } from "@/lib/hooks/use-cash-transactions";
import { useSuppliers } from "@/lib/hooks/use-suppliers";
import type { CashDirection, CashTransactionCategory, PaymentMethod } from "@/lib/types";

const NO_SUPPLIER = "none";
const MONEY_RE = /^\d+(\.\d{1,2})?$/;

type ManualCategory = Extract<CashTransactionCategory, "SUPPLIER_PAYMENT" | "MISC_EXPENSE" | "ADJUSTMENT">;

const categoryLabels: Record<ManualCategory, string> = {
  SUPPLIER_PAYMENT: "Supplier payment",
  MISC_EXPENSE: "Misc. expense",
  ADJUSTMENT: "Adjustment",
};

const directionLabels: Record<CashDirection, string> = { IN: "Cash in", OUT: "Cash out" };
const methodLabels: Record<PaymentMethod, string> = { CASH: "Cash", ONLINE: "Online" };

const defaultDirectionByCategory: Record<ManualCategory, CashDirection> = {
  SUPPLIER_PAYMENT: "OUT",
  MISC_EXPENSE: "OUT",
  ADJUSTMENT: "IN",
};

const schema = z.object({
  category: z.enum(["SUPPLIER_PAYMENT", "MISC_EXPENSE", "ADJUSTMENT"]),
  direction: z.enum(["IN", "OUT"]),
  method: z.enum(["CASH", "ONLINE"]),
  amount: z.string().trim().regex(MONEY_RE, "Enter a valid amount"),
  supplierId: z.string(),
  note: z.string().trim().min(1, "A note is required"),
});

type FormValues = z.infer<typeof schema>;

const emptyValues: FormValues = {
  category: "MISC_EXPENSE",
  direction: "OUT",
  method: "CASH",
  amount: "",
  supplierId: NO_SUPPLIER,
  note: "",
};

function round2(amount: number): number {
  return Math.round(amount * 100) / 100;
}

interface CashTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shiftSessionId: string;
  currentUserId: string;
}

export function CashTransactionDialog({
  open,
  onOpenChange,
  shiftSessionId,
  currentUserId,
}: CashTransactionDialogProps) {
  const { data: suppliers } = useSuppliers();
  const createCashTransaction = useCreateCashTransaction();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  });

  const category = useWatch({ control, name: "category" });

  useEffect(() => {
    if (open) reset(emptyValues);
  }, [open, reset]);

  async function onSubmit(values: FormValues) {
    try {
      await createCashTransaction.mutateAsync({
        shiftSessionId,
        direction: values.direction,
        method: values.method,
        category: values.category,
        amount: round2(Number(values.amount)),
        note: values.note,
        relatedOrderId: null,
        relatedSupplierId: values.category === "SUPPLIER_PAYMENT" && values.supplierId !== NO_SUPPLIER
          ? values.supplierId
          : null,
        createdByUserId: currentUserId,
      });
      toast.success("Transaction recorded");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add cash transaction</DialogTitle>
          <DialogDescription>Log money in or out of the drawer — e.g. a supplier payment or expense.</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <Field>
            <FieldLabel htmlFor="category">Category</FieldLabel>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    setValue("direction", defaultDirectionByCategory[value as ManualCategory]);
                  }}
                >
                  <SelectTrigger id="category" className="w-full">
                    <SelectValue>{(value: string) => categoryLabels[value as ManualCategory]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(categoryLabels) as ManualCategory[]).map((c) => (
                      <SelectItem key={c} value={c}>
                        {categoryLabels[c]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          {category === "SUPPLIER_PAYMENT" && (
            <Field>
              <FieldLabel htmlFor="supplierId">Supplier (optional)</FieldLabel>
              <Controller
                control={control}
                name="supplierId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="supplierId" className="w-full">
                      <SelectValue>
                        {(value: string) =>
                          value === NO_SUPPLIER
                            ? "None — see note"
                            : (suppliers?.find((s) => s.id === value)?.name ?? "")
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_SUPPLIER}>None — see note</SelectItem>
                      {suppliers?.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="direction">Direction</FieldLabel>
              <Controller
                control={control}
                name="direction"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="direction" className="w-full">
                      <SelectValue>{(value: string) => directionLabels[value as CashDirection]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(directionLabels) as CashDirection[]).map((d) => (
                        <SelectItem key={d} value={d}>
                          {directionLabels[d]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="method">Method</FieldLabel>
              <Controller
                control={control}
                name="method"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="method" className="w-full">
                      <SelectValue>{(value: string) => methodLabels[value as PaymentMethod]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(methodLabels) as PaymentMethod[]).map((m) => (
                        <SelectItem key={m} value={m}>
                          {methodLabels[m]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="amount">Amount (RM)</FieldLabel>
            <Input id="amount" type="number" min="0" step="0.01" placeholder="0.00" {...register("amount")} />
            <FieldError errors={[errors.amount]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="note">Note</FieldLabel>
            <Textarea id="note" placeholder="What is this for?" {...register("note")} />
            <FieldError errors={[errors.note]} />
          </Field>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              Record transaction
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
