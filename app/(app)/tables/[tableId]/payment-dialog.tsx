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
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useCreatePayment } from "@/lib/hooks/use-payments";
import type { Order, OrderItem, PaymentMethod } from "@/lib/types";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(amount);
}

function round2(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function itemOutstanding(item: OrderItem): number {
  return round2(item.lineTotal - item.paidAmount);
}

function itemLabel(item: OrderItem): string {
  return `${item.quantity}x ${item.nameSnapshot}${item.variantNameSnapshot ? ` (${item.variantNameSnapshot})` : ""}`;
}

type Stage = "SUMMARY" | "SELECT_ITEMS" | "PAY";
type PayFlow = "WHOLE" | "SPLIT" | null;

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order;
  currentUserId: string;
  onSettled: () => void;
}

export function PaymentDialog({ open, onOpenChange, order, currentUserId, onSettled }: PaymentDialogProps) {
  const [stage, setStage] = useState<Stage>("SUMMARY");
  const [payFlow, setPayFlow] = useState<PayFlow>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [cashReceivedInput, setCashReceivedInput] = useState("");
  const createPayment = useCreatePayment();

  const visibleItems = order.items.filter((item) => !item.removedAt);
  const outstandingItems = visibleItems.filter((item) => itemOutstanding(item) > 0);
  const due = round2(outstandingItems.reduce((sum, item) => sum + itemOutstanding(item), 0));
  const selectedTotal = round2(
    outstandingItems.filter((item) => selectedItemIds.includes(item.id)).reduce((sum, item) => sum + itemOutstanding(item), 0)
  );
  const paymentAmount = payFlow === "SPLIT" ? selectedTotal : due;

  const cashReceived = Number(cashReceivedInput);
  const cashReceivedValid = cashReceivedInput.trim() !== "" && !Number.isNaN(cashReceived) && cashReceived >= paymentAmount;
  const changeGiven = cashReceivedValid ? round2(cashReceived - paymentAmount) : 0;
  const canConfirm = method === "ONLINE" || cashReceivedValid;

  function resetDialogState() {
    setStage("SUMMARY");
    setPayFlow(null);
    setSelectedItemIds([]);
    setMethod("CASH");
    setCashReceivedInput("");
  }

  function handleOpenChange(next: boolean) {
    if (!next) resetDialogState();
    onOpenChange(next);
  }

  function toggleItem(itemId: string, checked: boolean) {
    setSelectedItemIds((prev) => (checked ? [...prev, itemId] : prev.filter((id) => id !== itemId)));
  }

  function handlePayWhole() {
    setPayFlow("WHOLE");
    setStage("PAY");
  }

  function handleSplitPayment() {
    setStage("SELECT_ITEMS");
  }

  function handleContinueSplit() {
    setPayFlow("SPLIT");
    setStage("PAY");
  }

  function handleBackFromPay() {
    setStage(payFlow === "SPLIT" ? "SELECT_ITEMS" : "SUMMARY");
  }

  async function handleConfirm() {
    try {
      const { order: updatedOrder } = await createPayment.mutateAsync({
        orderId: order.id,
        method,
        cashReceived: method === "CASH" ? cashReceived : null,
        receivedByUserId: currentUserId,
        orderItemIds: payFlow === "SPLIT" ? selectedItemIds : undefined,
      });
      if (updatedOrder.status === "PAID_CLOSED") {
        toast.success("Payment received — table is now vacant.");
        handleOpenChange(false);
        onSettled();
      } else {
        toast.success("Partial payment recorded.");
        resetDialogState();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Payment failed");
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {stage === "SUMMARY" ? "Order summary" : stage === "SELECT_ITEMS" ? "Select items to pay" : "Payment"}
          </DialogTitle>
          {stage === "SUMMARY" && <DialogDescription>Review the bill before taking payment.</DialogDescription>}
          {stage === "SELECT_ITEMS" && (
            <DialogDescription>Choose which items this payment covers.</DialogDescription>
          )}
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {stage !== "SELECT_ITEMS" && (
            <div className="flex flex-col gap-2">
              {visibleItems.map((item) => {
                const outstanding = itemOutstanding(item);
                const isPaid = outstanding <= 0;
                const isPartial = !isPaid && item.paidAmount > 0;
                return (
                  <div key={item.id} className="flex items-start justify-between gap-2 text-sm">
                    <div>
                      <p className={isPaid ? "text-muted-foreground" : ""}>{itemLabel(item)}</p>
                      {item.addOns.length > 0 && (
                        <p className="text-muted-foreground text-xs">
                          {item.addOns.map((a) => a.nameSnapshot).join(", ")}
                        </p>
                      )}
                      {isPaid && (
                        <Badge variant="outline" className="mt-1">
                          Paid
                        </Badge>
                      )}
                      {isPartial && (
                        <p className="text-muted-foreground text-xs">
                          {formatPrice(item.paidAmount)} of {formatPrice(item.lineTotal)} paid
                        </p>
                      )}
                    </div>
                    <span className={isPaid ? "text-muted-foreground" : ""}>{formatPrice(item.lineTotal)}</span>
                  </div>
                );
              })}
            </div>
          )}

          {stage === "SELECT_ITEMS" && (
            <div className="flex flex-col gap-2">
              {outstandingItems.map((item) => {
                const outstanding = itemOutstanding(item);
                const checked = selectedItemIds.includes(item.id);
                return (
                  <label key={item.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2">
                      <Checkbox checked={checked} onCheckedChange={(v) => toggleItem(item.id, !!v)} />
                      {itemLabel(item)}
                      {item.paidAmount > 0 && (
                        <span className="text-muted-foreground text-xs">
                          ({formatPrice(item.paidAmount)} already paid)
                        </span>
                      )}
                    </span>
                    <span>{formatPrice(outstanding)}</span>
                  </label>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between border-t pt-3 text-sm font-medium">
            <span>
              {stage === "PAY" && payFlow === "SPLIT"
                ? "Amount to collect now"
                : stage === "SELECT_ITEMS"
                  ? "Selected"
                  : "Amount due"}
            </span>
            <span>
              {formatPrice(stage === "SELECT_ITEMS" ? selectedTotal : stage === "PAY" ? paymentAmount : due)}
            </span>
          </div>

          {stage === "PAY" && (
            <div className="flex flex-col gap-4 border-t pt-4">
              <Tabs value={method} onValueChange={(value) => setMethod(value as PaymentMethod)}>
                <TabsList className="w-full">
                  <TabsTrigger value="CASH" className="flex-1">
                    Cash
                  </TabsTrigger>
                  <TabsTrigger value="ONLINE" className="flex-1">
                    Online
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="CASH">
                  <Field>
                    <FieldLabel htmlFor="cashReceived">Cash received (RM)</FieldLabel>
                    <Input
                      id="cashReceived"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={cashReceivedInput}
                      onChange={(e) => setCashReceivedInput(e.target.value)}
                    />
                    <FieldError
                      errors={
                        cashReceivedInput.trim() !== "" && !cashReceivedValid
                          ? [{ message: `Must be at least ${formatPrice(paymentAmount)}` }]
                          : []
                      }
                    />
                  </Field>
                  {cashReceivedValid && (
                    <div className="mt-3 flex items-center justify-between text-sm font-medium">
                      <span>Change</span>
                      <span>{formatPrice(changeGiven)}</span>
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="ONLINE">
                  <p className="text-muted-foreground text-sm">
                    Confirm once the online payment of {formatPrice(paymentAmount)} has been received.
                  </p>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </div>

        <DialogFooter>
          {stage === "SUMMARY" ? (
            <>
              <Button type="button" variant="outline" onClick={handleSplitPayment}>
                Split payment
              </Button>
              <Button type="button" onClick={handlePayWhole}>
                Pay whole amount
              </Button>
            </>
          ) : stage === "SELECT_ITEMS" ? (
            <>
              <Button type="button" variant="outline" onClick={() => setStage("SUMMARY")}>
                Back
              </Button>
              <Button type="button" disabled={selectedItemIds.length === 0} onClick={handleContinueSplit}>
                Continue
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={handleBackFromPay}>
                Back
              </Button>
              <Button type="button" disabled={!canConfirm || createPayment.isPending} onClick={handleConfirm}>
                {method === "CASH" ? "Confirm payment" : "Payment received"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
