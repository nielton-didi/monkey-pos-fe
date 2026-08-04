"use client";

import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CashTransaction, PaymentMethod } from "@/lib/types";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(amount);
}

function round2(amount: number): number {
  return Math.round(amount * 100) / 100;
}

// Same formula shift-repository.ts's close() uses for expectedCashAmount —
// centralized here (rather than duplicated per dialog) since the current-shift
// banner and the past-shift detail dialog both need to show it and must agree.
export function computeMethodTotal(transactions: CashTransaction[], method: PaymentMethod): number {
  return round2(
    transactions
      .filter((t) => t.method === method)
      .reduce((sum, t) => sum + (t.direction === "IN" ? t.amount : -t.amount), 0)
  );
}

export const cashTransactionCategoryLabels: Record<CashTransaction["category"], string> = {
  ORDER_PAYMENT: "Order payment",
  SUPPLIER_PAYMENT: "Supplier payment",
  MISC_EXPENSE: "Misc. expense",
  ADJUSTMENT: "Adjustment",
  OPENING_FLOAT: "Opening float",
};

interface CashTransactionsTableProps {
  transactions: CashTransaction[];
  userName: (userId: string) => string;
}

export function CashTransactionsTable({ transactions, userName }: CashTransactionsTableProps) {
  if (transactions.length === 0) {
    return <p className="text-muted-foreground text-sm">No transactions yet.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Time</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Direction</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead>Note</TableHead>
          <TableHead>By</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {[...transactions].reverse().map((t) => (
          <TableRow key={t.id}>
            <TableCell className="text-muted-foreground text-xs">
              {format(new Date(t.createdAt), "h:mm a")}
            </TableCell>
            <TableCell>{cashTransactionCategoryLabels[t.category]}</TableCell>
            <TableCell>
              <Badge variant={t.direction === "IN" ? "outline" : "secondary"}>
                {t.direction === "IN" ? "In" : "Out"}
              </Badge>
            </TableCell>
            <TableCell>{t.method === "CASH" ? "Cash" : "Online"}</TableCell>
            <TableCell className="text-right">{formatPrice(t.amount)}</TableCell>
            <TableCell className="text-muted-foreground text-xs">{t.note ?? "—"}</TableCell>
            <TableCell className="text-muted-foreground text-xs">{userName(t.createdByUserId)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
