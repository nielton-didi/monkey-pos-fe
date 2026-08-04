"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { useSuppliers, useRemoveSupplier } from "@/lib/hooks/use-suppliers";
import { useSessionStore } from "@/lib/store/session-store";
import { SupplierFormDialog } from "./supplier-form-dialog";
import type { Supplier } from "@/lib/types";

export default function SuppliersPage() {
  const currentUser = useSessionStore((state) => state.currentUser);
  const canManageSuppliers = currentUser?.role !== "CASHIER";

  const { data: suppliers, isLoading } = useSuppliers();
  const removeSupplier = useRemoveSupplier();

  const [supplierDialogOpen, setSupplierDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [deletingSupplier, setDeletingSupplier] = useState<Supplier | null>(null);

  function openCreateSupplier() {
    setEditingSupplier(null);
    setSupplierDialogOpen(true);
  }

  function openEditSupplier(supplier: Supplier) {
    setEditingSupplier(supplier);
    setSupplierDialogOpen(true);
  }

  async function confirmDeleteSupplier() {
    if (!deletingSupplier) return;
    try {
      await removeSupplier.mutateAsync(deletingSupplier.id);
      toast.success(`${deletingSupplier.name} removed`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setDeletingSupplier(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Suppliers</h1>
        <p className="text-muted-foreground text-sm">
          Manage the supplier list used when logging supplier payments.
        </p>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Supplier list</CardTitle>
            <CardDescription>Suppliers can be selected when logging a supplier payment.</CardDescription>
          </div>
          {canManageSuppliers && <Button onClick={openCreateSupplier}>Add supplier</Button>}
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading suppliers…</p>
          ) : suppliers && suppliers.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact info</TableHead>
                  {canManageSuppliers && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.map((supplier) => (
                  <TableRow key={supplier.id}>
                    <TableCell>{supplier.name}</TableCell>
                    <TableCell className="text-muted-foreground">{supplier.contactInfo || "—"}</TableCell>
                    {canManageSuppliers && (
                      <TableCell className="flex justify-end gap-2 text-right">
                        <Button variant="outline" size="sm" onClick={() => openEditSupplier(supplier)}>
                          Edit
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setDeletingSupplier(supplier)}>
                          Remove
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground text-sm">No suppliers added yet.</p>
          )}
        </CardContent>
      </Card>

      <SupplierFormDialog open={supplierDialogOpen} onOpenChange={setSupplierDialogOpen} supplier={editingSupplier} />
      <AlertDialog open={!!deletingSupplier} onOpenChange={(open) => !open && setDeletingSupplier(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deletingSupplier?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the supplier. Past transactions referencing them are unaffected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteSupplier} disabled={removeSupplier.isPending}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
