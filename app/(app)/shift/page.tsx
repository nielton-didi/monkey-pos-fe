"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCurrentShift } from "@/lib/hooks/use-shift";
import { useCashTransactionsForShift } from "@/lib/hooks/use-cash-transactions";
import { useUsers } from "@/lib/hooks/use-users";
import { useSessionStore } from "@/lib/store/session-store";
import { OpenShiftDialog } from "./open-shift-dialog";
import { CloseShiftDialog } from "./close-shift-dialog";
import { CashTransactionDialog } from "./cash-transaction-dialog";
import { CashTransactionsTable, computeMethodTotal } from "./cash-transactions-table";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(amount);
}

export default function ShiftPage() {
  const currentUser = useSessionStore((state) => state.currentUser);

  const { data: currentShift, isLoading: shiftLoading } = useCurrentShift();
  const { data: transactions, isLoading: transactionsLoading } = useCashTransactionsForShift(
    currentShift?.id ?? null
  );
  const { data: users } = useUsers();

  const [openShiftDialogOpen, setOpenShiftDialogOpen] = useState(false);
  const [closeShiftDialogOpen, setCloseShiftDialogOpen] = useState(false);
  const [addTxnDialogOpen, setAddTxnDialogOpen] = useState(false);

  function userName(userId: string): string {
    return users?.find((u) => u.id === userId)?.name ?? userId;
  }

  const expectedCash = transactions ? computeMethodTotal(transactions, "CASH") : 0;
  const expectedOnline = transactions ? computeMethodTotal(transactions, "ONLINE") : 0;

  return (
    <div className="flex flex-col gap-4">
      {!shiftLoading && !currentShift && (
        <Card>
          <CardHeader>
            <CardTitle>No shift open</CardTitle>
            <CardDescription>Open a shift with the opening cash amount before taking any orders.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setOpenShiftDialogOpen(true)}>Open shift</Button>
          </CardContent>
        </Card>
      )}

      {currentShift && (
        <>
          <Card>
            <CardHeader className="flex-row items-start justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  Shift open
                  <Badge variant="outline">OPEN</Badge>
                </CardTitle>
                <CardDescription>
                  Opened {format(new Date(currentShift.openedAt), "d MMM yyyy, h:mm a")} by{" "}
                  {userName(currentShift.openedByUserId)} · Opening float {formatPrice(currentShift.openingCashAmount)}
                </CardDescription>
              </div>
              <Button variant="destructive" onClick={() => setCloseShiftDialogOpen(true)}>
                Close shift
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 border-t pt-4 text-sm">
              <div className="flex items-center justify-between font-medium">
                <span>Expected cash in drawer</span>
                <span>{formatPrice(expectedCash)}</span>
              </div>
              <div className="text-muted-foreground flex items-center justify-between">
                <span>Expected online (not physically counted)</span>
                <span>{formatPrice(expectedOnline)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Cash transactions</CardTitle>
                <CardDescription>Order payments are logged automatically; add manual entries here.</CardDescription>
              </div>
              <Button variant="outline" onClick={() => setAddTxnDialogOpen(true)}>
                Add transaction
              </Button>
            </CardHeader>
            <CardContent>
              {transactionsLoading ? (
                <p className="text-muted-foreground text-sm">Loading transactions…</p>
              ) : (
                <CashTransactionsTable transactions={transactions ?? []} userName={userName} />
              )}
            </CardContent>
          </Card>
        </>
      )}

      {currentUser && (
        <>
          <OpenShiftDialog
            open={openShiftDialogOpen}
            onOpenChange={setOpenShiftDialogOpen}
            currentUserId={currentUser.id}
          />
          {currentShift && (
            <>
              <CloseShiftDialog
                open={closeShiftDialogOpen}
                onOpenChange={setCloseShiftDialogOpen}
                shift={currentShift}
                expectedCashAmount={expectedCash}
                currentUserId={currentUser.id}
                onClosed={() => setCloseShiftDialogOpen(false)}
              />
              <CashTransactionDialog
                open={addTxnDialogOpen}
                onOpenChange={setAddTxnDialogOpen}
                shiftSessionId={currentShift.id}
                currentUserId={currentUser.id}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
