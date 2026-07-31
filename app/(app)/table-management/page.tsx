"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useTables, useRemoveTable } from "@/lib/hooks/use-tables";
import { useSessionStore } from "@/lib/store/session-store";
import { TableFormDialog } from "./table-form-dialog";
import type { RestaurantTable } from "@/lib/types";

export default function TableManagementPage() {
  const { data: tables, isLoading } = useTables();
  const removeTable = useRemoveTable();
  const currentUser = useSessionStore((state) => state.currentUser);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null);
  const [deletingTable, setDeletingTable] = useState<RestaurantTable | null>(null);

  if (currentUser && currentUser.role === "CASHIER") {
    return (
      <p className="text-muted-foreground text-sm">
        You don&apos;t have access to this page.
      </p>
    );
  }

  function openCreate() {
    setEditingTable(null);
    setDialogOpen(true);
  }

  function openEdit(table: RestaurantTable) {
    setEditingTable(table);
    setDialogOpen(true);
  }

  async function confirmDelete() {
    if (!deletingTable) return;
    try {
      await removeTable.mutateAsync(deletingTable.id);
      toast.success(`${deletingTable.code} removed`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setDeletingTable(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Table Management</h1>
          <p className="text-muted-foreground text-sm">
            Add, rename, and remove tables and takeaways.
          </p>
        </div>
        <Button onClick={openCreate}>Add table</Button>
      </div>
      <Card>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading tables…</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tables?.map((table) => (
                  <TableRow key={table.id}>
                    <TableCell className="font-mono">{table.code}</TableCell>
                    <TableCell>{table.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {table.type === "DINE_IN" ? "Dine-in" : "Takeaway"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={table.status === "VACANT" ? "outline" : "default"}>
                        {table.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="flex justify-end gap-2 text-right">
                      <Button variant="outline" size="sm" onClick={() => openEdit(table)}>
                        Rename
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setDeletingTable(table)}>
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <TableFormDialog open={dialogOpen} onOpenChange={setDialogOpen} table={editingTable} />
      <AlertDialog open={!!deletingTable} onOpenChange={(open) => !open && setDeletingTable(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deletingTable?.code}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the table. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={removeTable.isPending}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
