"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { buttonVariants } from "@/components/ui/button";
import { useShifts } from "@/lib/hooks/use-shift";
import { useCashTransactionsForShift } from "@/lib/hooks/use-cash-transactions";
import { useUsers } from "@/lib/hooks/use-users";
import { CashTransactionsTable, computeMethodTotal } from "../../cash-transactions-table";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(amount);
}

function round2(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export default function ShiftDetailPage() {
  const { shiftId } = useParams<{ shiftId: string }>();
  const { data: shifts, isLoading: shiftsLoading } = useShifts();
  const { data: transactions, isLoading: transactionsLoading } = useCashTransactionsForShift(shiftId ?? null);
  const { data: users } = useUsers();

  const shift = shifts?.find((s) => s.id === shiftId);

  function userName(userId: string): string {
    return users?.find((u) => u.id === userId)?.name ?? userId;
  }

  const backLink = (
    <Link href="/shift/history" className={buttonVariants({ variant: "ghost", size: "sm" })}>
      <ArrowLeft />
      Back to history
    </Link>
  );

  if (shiftsLoading) {
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <p className="text-muted-foreground text-sm">Loading shift…</p>
      </div>
    );
  }

  if (!shift) {
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <p className="text-muted-foreground text-sm">Shift not found.</p>
      </div>
    );
  }

  const expectedCash = transactions ? computeMethodTotal(transactions, "CASH") : 0;
  const expectedOnline = transactions ? computeMethodTotal(transactions, "ONLINE") : 0;
  const variance = round2((shift.closingCashAmount ?? 0) - (shift.expectedCashAmount ?? 0));

  return (
    <div className="flex flex-col gap-4">
      {backLink}

      <div>
        <h2 className="text-lg font-semibold">{format(new Date(shift.openedAt), "d MMM yyyy")}</h2>
        <p className="text-muted-foreground text-sm">
          {format(new Date(shift.openedAt), "h:mm a")} –{" "}
          {shift.closedAt ? format(new Date(shift.closedAt), "h:mm a") : "open"} · Opened by{" "}
          {userName(shift.openedByUserId)}
          {shift.closedByUserId ? `, closed by ${userName(shift.closedByUserId)}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg border p-4 text-sm sm:grid-cols-3">
        <div className="flex flex-col">
          <span className="text-muted-foreground text-xs">Opening float</span>
          <span className="font-medium">{formatPrice(shift.openingCashAmount)}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-muted-foreground text-xs">Expected cash</span>
          <span className="font-medium">{formatPrice(shift.expectedCashAmount ?? expectedCash)}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-muted-foreground text-xs">Actual cash counted</span>
          <span className="font-medium">
            {shift.closingCashAmount != null ? formatPrice(shift.closingCashAmount) : "—"}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-muted-foreground text-xs">Variance</span>
          <span
            className={
              "font-medium " +
              (shift.closingCashAmount == null
                ? "text-muted-foreground"
                : variance === 0
                  ? "text-muted-foreground"
                  : variance > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-destructive")
            }
          >
            {shift.closingCashAmount == null
              ? "—"
              : variance === 0
                ? "Balanced"
                : variance > 0
                  ? `+${formatPrice(variance)}`
                  : formatPrice(variance)}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-muted-foreground text-xs">Expected online</span>
          <span className="font-medium">{formatPrice(expectedOnline)}</span>
        </div>
      </div>

      {transactionsLoading ? (
        <p className="text-muted-foreground text-sm">Loading transactions…</p>
      ) : (
        <CashTransactionsTable transactions={transactions ?? []} userName={userName} />
      )}
    </div>
  );
}
