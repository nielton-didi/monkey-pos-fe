"use client";

import Link from "next/link";
import { format } from "date-fns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useShifts } from "@/lib/hooks/use-shift";
import type { ShiftSession } from "@/lib/types";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(amount);
}

function round2(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export default function ShiftHistoryPage() {
  const { data: shifts, isLoading } = useShifts();
  const closedShifts = (shifts ?? []).filter((s): s is ShiftSession => s.status === "CLOSED");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Past shifts</CardTitle>
        <CardDescription>Closed shifts with their reconciliation result.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-muted-foreground text-sm">Loading shifts…</p>
        ) : closedShifts.length === 0 ? (
          <p className="text-muted-foreground text-sm">No closed shifts yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Opened</TableHead>
                <TableHead>Closed</TableHead>
                <TableHead className="text-right">Opening float</TableHead>
                <TableHead className="text-right">Expected</TableHead>
                <TableHead className="text-right">Actual</TableHead>
                <TableHead className="text-right">Variance</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {closedShifts.map((shift) => {
                const variance = round2((shift.closingCashAmount ?? 0) - (shift.expectedCashAmount ?? 0));
                return (
                  <TableRow key={shift.id}>
                    <TableCell className="text-xs">
                      {format(new Date(shift.openedAt), "d MMM, h:mm a")}
                    </TableCell>
                    <TableCell className="text-xs">
                      {shift.closedAt ? format(new Date(shift.closedAt), "d MMM, h:mm a") : "—"}
                    </TableCell>
                    <TableCell className="text-right">{formatPrice(shift.openingCashAmount)}</TableCell>
                    <TableCell className="text-right">{formatPrice(shift.expectedCashAmount ?? 0)}</TableCell>
                    <TableCell className="text-right">{formatPrice(shift.closingCashAmount ?? 0)}</TableCell>
                    <TableCell
                      className={
                        "text-right " +
                        (variance === 0
                          ? "text-muted-foreground"
                          : variance > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-destructive")
                      }
                    >
                      {variance === 0 ? "Balanced" : variance > 0 ? `+${formatPrice(variance)}` : formatPrice(variance)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/shift/history/${shift.id}`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        View
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
