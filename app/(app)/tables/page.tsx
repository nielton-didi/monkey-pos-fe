"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTables } from "@/lib/hooks/use-tables";
import { useOrderDraftStore } from "@/lib/store/order-draft-store";

export default function TablesPage() {
  const { data: tables, isLoading } = useTables();
  const clearCart = useOrderDraftStore((state) => state.clearCart);

  // Landing back on the table grid means any in-progress draft was either
  // saved, explicitly discarded, or abandoned (e.g. left via the sidebar) —
  // either way it shouldn't leak into the next order someone starts.
  useEffect(() => {
    clearCart();
  }, [clearCart]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Tables</h1>
        <p className="text-muted-foreground text-sm">Tap a table to open its order.</p>
      </div>
      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading tables…</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {tables?.map((table) => (
            <Link key={table.id} href={`/tables/${table.id}`}>
              <Card className="cursor-pointer transition-colors hover:bg-muted/50">
                <CardHeader className="items-center gap-1 text-center">
                  <CardTitle className="text-base">{table.name}</CardTitle>
                  <Badge variant={table.status === "VACANT" ? "outline" : "default"}>
                    {table.status === "VACANT" ? "Vacant" : "Occupied"}
                  </Badge>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
