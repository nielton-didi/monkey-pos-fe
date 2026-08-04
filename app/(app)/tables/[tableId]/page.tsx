"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { useTables } from "@/lib/hooks/use-tables";
import { useAddOns, useMenuGroups, useMenuItems } from "@/lib/hooks/use-menu";
import {
  useActiveOrderForTable,
  useAddOrderItems,
  useCancelOrder,
  useCreateOrder,
  useRemoveOrderItem,
  useUpdateOrderItem,
} from "@/lib/hooks/use-orders";
import { useUsers } from "@/lib/hooks/use-users";
import { useOrderDraftStore } from "@/lib/store/order-draft-store";
import { useSessionStore } from "@/lib/store/session-store";
import { MenuItemDetailDialog } from "./menu-item-detail-dialog";
import { PaymentDialog } from "./payment-dialog";
import { RemarkConfirmDialog } from "./remark-confirm-dialog";
import type { MenuCategory, MenuItem, OrderItem } from "@/lib/types";
import type { AddOrderItemInput } from "@/lib/data/order-repository";
import type { ConfiguredOrderLine, DraftOrderItem } from "@/lib/store/order-draft-store";
import type { MenuItemDetailInitial } from "./menu-item-detail-dialog";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(amount);
}

function menuItemPriceLabel(item: MenuItem) {
  if (item.pricingType === "VARIABLE") return "Variable price";
  const base = item.basePrice ?? 0;
  if (item.variants.length === 0) return formatPrice(base);
  const minDelta = Math.min(0, ...item.variants.map((v) => v.priceDelta));
  return `From ${formatPrice(base + minDelta)}`;
}

// Reconstructs the dialog's editable fields (variant/manual price/add-ons/qty)
// from an already-configured line (a draft cart item or a saved order item),
// looked up against the menu item's *current* pricing/variants.
function buildInitial(
  sourceItem: MenuItem,
  line: { variantId: string | null; unitPriceSnapshot: number; quantity: number; addOns: { addOnId: string }[] }
): MenuItemDetailInitial {
  const variant = sourceItem.variants.find((v) => v.id === line.variantId);
  const variantDelta = variant?.priceDelta ?? 0;
  const manualPrice =
    sourceItem.pricingType === "VARIABLE"
      ? String(Math.round((line.unitPriceSnapshot - variantDelta) * 100) / 100)
      : "";
  return {
    variantId: line.variantId,
    manualPrice,
    selectedAddOnIds: line.addOns.map((a) => a.addOnId),
    quantity: line.quantity,
  };
}

function CategoryMenuGrid({
  category,
  disabled,
  onSelectItem,
}: {
  category: MenuCategory;
  disabled: boolean;
  onSelectItem: (item: MenuItem) => void;
}) {
  const { data: items, isLoading } = useMenuItems();
  const { data: groups } = useMenuGroups();

  const categoryItems = (items ?? []).filter((item) => item.category === category && item.isAvailable);
  const categoryGroups = (groups ?? [])
    .filter((g) => g.category === category)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const ungroupedItems = categoryItems.filter((item) => !item.groupId);

  if (isLoading) return <p className="text-muted-foreground text-sm">Loading menu…</p>;

  function renderItemButton(item: MenuItem) {
    return (
      <button
        key={item.id}
        type="button"
        disabled={disabled}
        onClick={() => onSelectItem(item)}
        className="flex flex-col items-start gap-1 rounded-lg border p-3 text-left text-sm transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
      >
        <span className="font-medium">{item.name}</span>
        <span className="text-muted-foreground text-xs">{menuItemPriceLabel(item)}</span>
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {categoryGroups.map((group) => {
        const groupItems = categoryItems.filter((item) => item.groupId === group.id);
        if (groupItems.length === 0) return null;
        return (
          <div key={group.id}>
            <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">{group.name}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{groupItems.map(renderItemButton)}</div>
          </div>
        );
      })}
      {ungroupedItems.length > 0 && (
        <div>
          {categoryGroups.length > 0 && (
            <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">Ungrouped</p>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{ungroupedItems.map(renderItemButton)}</div>
        </div>
      )}
      {categoryItems.length === 0 && <p className="text-muted-foreground text-sm">No items available.</p>}
    </div>
  );
}

type DialogTarget =
  | { mode: "add"; item: MenuItem }
  | { mode: "edit-draft"; item: MenuItem; draftId: string; initial: MenuItemDetailInitial }
  | { mode: "edit-saved"; item: MenuItem; orderItemId: string; initial: MenuItemDetailInitial };

export default function TableOrderPage() {
  const { tableId } = useParams<{ tableId: string }>();
  const router = useRouter();

  const cartItems = useOrderDraftStore((state) => state.cartItems);
  const addCartItem = useOrderDraftStore((state) => state.addCartItem);
  const updateCartItem = useOrderDraftStore((state) => state.updateCartItem);
  const removeCartItem = useOrderDraftStore((state) => state.removeCartItem);
  const clearCart = useOrderDraftStore((state) => state.clearCart);
  const currentUser = useSessionStore((state) => state.currentUser);

  const { data: tables } = useTables();
  const { data: menuItems } = useMenuItems();
  const { data: addOns } = useAddOns();
  const { data: users } = useUsers();
  const { data: activeOrder } = useActiveOrderForTable(tableId);
  const createOrder = useCreateOrder();
  const addOrderItems = useAddOrderItems();
  const removeOrderItem = useRemoveOrderItem();
  const updateOrderItem = useUpdateOrderItem();
  const cancelOrder = useCancelOrder();

  const [isEditing, setIsEditing] = useState(false);
  const [dialogTarget, setDialogTarget] = useState<DialogTarget | null>(null);
  const [itemDialogKey, setItemDialogKey] = useState(0);

  const [discardAlertOpen, setDiscardAlertOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<OrderItem | null>(null);
  const [cancelOrderDialogOpen, setCancelOrderDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);

  const table = tables?.find((t) => t.id === tableId) ?? null;
  const orderPageStatus: "DRAFT" | "EDITING" | "CONFIRMED" = !activeOrder ? "DRAFT" : isEditing ? "EDITING" : "CONFIRMED";

  function userName(userId: string | null) {
    if (!userId) return "Unknown";
    return users?.find((u) => u.id === userId)?.name ?? "Unknown";
  }

  function openAddDialog(item: MenuItem) {
    setDialogTarget({ mode: "add", item });
    setItemDialogKey((key) => key + 1);
  }

  function openEditDraftDialog(draftItem: DraftOrderItem) {
    const sourceItem = menuItems?.find((m) => m.id === draftItem.menuItemId);
    if (!sourceItem) return;
    setDialogTarget({
      mode: "edit-draft",
      item: sourceItem,
      draftId: draftItem.draftId,
      initial: buildInitial(sourceItem, draftItem),
    });
    setItemDialogKey((key) => key + 1);
  }

  function openEditSavedDialog(orderItem: OrderItem) {
    const sourceItem = menuItems?.find((m) => m.id === orderItem.menuItemId);
    if (!sourceItem) return;
    setDialogTarget({
      mode: "edit-saved",
      item: sourceItem,
      orderItemId: orderItem.id,
      initial: buildInitial(sourceItem, orderItem),
    });
    setItemDialogKey((key) => key + 1);
  }

  function handleDialogConfirm(line: ConfiguredOrderLine) {
    if (!dialogTarget) return;
    if (dialogTarget.mode === "add") {
      addCartItem({ ...line, draftId: `draft_${nanoid(8)}` });
    } else if (dialogTarget.mode === "edit-draft") {
      updateCartItem(dialogTarget.draftId, line);
    } else if (dialogTarget.mode === "edit-saved" && activeOrder) {
      updateOrderItem.mutate(
        {
          orderId: activeOrder.id,
          itemId: dialogTarget.orderItemId,
          input: {
            variantId: line.variantId,
            variantNameSnapshot: line.variantNameSnapshot,
            unitPriceSnapshot: line.unitPriceSnapshot,
            quantity: line.quantity,
            addOns: line.addOns,
          },
        },
        {
          onError: (error) => toast.error(error instanceof Error ? error.message : "Something went wrong"),
        }
      );
    }
  }

  const draftTotal = cartItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const existingTotal = activeOrder?.totalAmount ?? 0;
  const runningTotal = Math.round((draftTotal + existingTotal) * 100) / 100;
  const isSaving = createOrder.isPending || addOrderItems.isPending;

  async function handleSave() {
    if (!table || !currentUser) return;
    if (cartItems.length === 0) {
      // Nothing new was added to the draft cart — in-place edits/removals on
      // saved items already applied immediately, so there's nothing to
      // append. Submit here just means "done editing."
      if (orderPageStatus === "EDITING") setIsEditing(false);
      return;
    }
    const items: AddOrderItemInput[] = cartItems.map((item) => ({
      menuItemId: item.menuItemId,
      nameSnapshot: item.nameSnapshot,
      variantId: item.variantId,
      variantNameSnapshot: item.variantNameSnapshot,
      unitPriceSnapshot: item.unitPriceSnapshot,
      quantity: item.quantity,
      addOns: item.addOns,
    }));
    try {
      if (activeOrder) {
        await addOrderItems.mutateAsync({ orderId: activeOrder.id, items });
      } else {
        await createOrder.mutateAsync({ tableId: table.id, createdByUserId: currentUser.id, items });
      }
      toast.success("Order saved");
      clearCart();
      setIsEditing(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  function handleFooterCancel() {
    clearCart();
    setIsEditing(false);
  }

  function handleClose() {
    if (cartItems.length === 0) {
      clearCart();
      router.push("/tables");
      return;
    }
    setDiscardAlertOpen(true);
  }

  function confirmDiscard() {
    clearCart();
    setDiscardAlertOpen(false);
    router.push("/tables");
  }

  function handleTableChange(newTableId: string | null) {
    if (!newTableId || newTableId === tableId) return;
    router.replace(`/tables/${newTableId}`);
  }

  function handleMakePayment() {
    setPaymentDialogOpen(true);
  }

  function handlePaymentSettled() {
    clearCart();
    setIsEditing(false);
    router.push("/tables");
  }

  async function confirmRemoveItem(remark: string) {
    if (!activeOrder || !deletingItem || !currentUser) return;
    try {
      await removeOrderItem.mutateAsync({
        orderId: activeOrder.id,
        itemId: deletingItem.id,
        input: { removedReason: remark, removedByUserId: currentUser.id },
      });
      toast.success("Item removed");
      setDeletingItem(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  async function confirmCancelOrder(remark: string) {
    if (!activeOrder || !currentUser) return;
    try {
      await cancelOrder.mutateAsync({
        orderId: activeOrder.id,
        input: { cancelledReason: remark, cancelledByUserId: currentUser.id },
      });
      toast.success("Order deleted");
      setCancelOrderDialogOpen(false);
      clearCart();
      setIsEditing(false);
      router.push("/tables");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  const vacantTables = (tables ?? []).filter((t) => t.status === "VACANT");

  return (
    // 3rem below matches the shared app shell's header height (h-12 in
    // app/(app)/layout.tsx); -m-4 cancels that layout's p-4 so this page gets
    // an exact, non-scrolling viewport-height shell of its own without
    // touching the shared file (which every other page also renders inside).
    <div className="-m-4 flex h-[calc(100svh-3rem)] flex-col">
      <div className="flex items-center justify-between gap-2 border-b bg-background px-4 py-3">
        <div className="flex items-center gap-2">
          {orderPageStatus === "DRAFT" ? (
            <Select value={tableId} onValueChange={handleTableChange}>
              <SelectTrigger className="w-40">
                <SelectValue>{(value: string) => tables?.find((t) => t.id === value)?.name ?? ""}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {vacantTables.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <h1 className="text-lg font-semibold">{table?.name ?? "Table"}</h1>
          )}
          {table && (
            <Badge variant={table.status === "VACANT" ? "outline" : "default"}>
              {table.status === "VACANT" ? "Vacant" : "Occupied"}
            </Badge>
          )}
          <Badge variant={orderPageStatus === "CONFIRMED" ? "default" : "secondary"}>
            {orderPageStatus === "DRAFT" ? "Draft" : orderPageStatus === "EDITING" ? "Editing" : "Confirmed"}
          </Badge>
          {activeOrder?.status === "PARTIALLY_PAID" && <Badge variant="outline">Partially paid</Badge>}
        </div>
        <div className="flex items-center gap-2">
          {activeOrder && activeOrder.status !== "PARTIALLY_PAID" && (
            <Button variant="destructive" size="sm" onClick={() => setCancelOrderDialogOpen(true)}>
              Delete order
            </Button>
          )}
          {orderPageStatus === "CONFIRMED" && (
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
              Edit order
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleClose}>
            Close
          </Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[2fr_1fr]">
        <div className="min-h-0 overflow-y-auto border-r p-4">
          <Tabs defaultValue="FOOD">
            <TabsList>
              <TabsTrigger value="FOOD">Food</TabsTrigger>
              <TabsTrigger value="BEVERAGE">Beverages</TabsTrigger>
            </TabsList>
            <TabsContent value="FOOD">
              <CategoryMenuGrid
                category="FOOD"
                disabled={orderPageStatus === "CONFIRMED"}
                onSelectItem={openAddDialog}
              />
            </TabsContent>
            <TabsContent value="BEVERAGE">
              <CategoryMenuGrid
                category="BEVERAGE"
                disabled={orderPageStatus === "CONFIRMED"}
                onSelectItem={openAddDialog}
              />
            </TabsContent>
          </Tabs>
        </div>

        <div className="min-h-0 overflow-y-auto p-4">
          <div className="flex flex-col gap-4">
            {activeOrder && activeOrder.items.length > 0 && (
              <div>
                <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">
                  Current order
                </p>
                <div className="flex flex-col gap-2">
                  {activeOrder.items.map((item) => {
                    const isPaid = !item.removedAt && item.paidAmount >= item.lineTotal;
                    const isPartiallyPaid = !item.removedAt && !isPaid && item.paidAmount > 0;
                    const editable =
                      isEditing &&
                      !item.removedAt &&
                      item.paidAmount === 0 &&
                      menuItems?.some((m) => m.id === item.menuItemId);
                    return (
                      <div
                        key={item.id}
                        role={editable ? "button" : undefined}
                        tabIndex={editable ? 0 : undefined}
                        onClick={editable ? () => openEditSavedDialog(item) : undefined}
                        className={`border-b py-1 text-sm last:border-b-0 ${editable ? "cursor-pointer rounded-md px-1 hover:bg-muted/50" : ""}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className={item.removedAt ? "text-muted-foreground line-through" : ""}>
                            <p>
                              {item.quantity}x {item.nameSnapshot}
                              {item.variantNameSnapshot ? ` (${item.variantNameSnapshot})` : ""}
                            </p>
                            {item.addOns.length > 0 && (
                              <p className="text-muted-foreground text-xs">
                                {item.addOns.map((a) => a.nameSnapshot).join(", ")}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={item.removedAt ? "text-muted-foreground line-through" : ""}>
                              {formatPrice(item.lineTotal)}
                            </span>
                            {!item.removedAt && item.paidAmount === 0 && (
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeletingItem(item);
                                }}
                              >
                                ×
                              </Button>
                            )}
                          </div>
                        </div>
                        {item.removedAt && (
                          <p className="text-destructive text-xs">
                            Removed by {userName(item.removedByUserId)}: {`"${item.removedReason}"`}
                          </p>
                        )}
                        {isPaid && (
                          <Badge variant="outline" className="mt-1">
                            Paid
                          </Badge>
                        )}
                        {isPartiallyPaid && (
                          <p className="text-muted-foreground text-xs">
                            {formatPrice(item.paidAmount)} of {formatPrice(item.lineTotal)} paid
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {cartItems.length > 0 && (
              <div>
                <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">New items</p>
                <div className="flex flex-col gap-2">
                  {cartItems.map((item) => (
                    <div
                      key={item.draftId}
                      role="button"
                      tabIndex={0}
                      onClick={() => openEditDraftDialog(item)}
                      className="flex cursor-pointer items-center justify-between rounded-md border-b px-1 py-1 text-sm last:border-b-0 hover:bg-muted/50"
                    >
                      <div>
                        <p>
                          {item.quantity}x {item.nameSnapshot}
                          {item.variantNameSnapshot ? ` (${item.variantNameSnapshot})` : ""}
                        </p>
                        {item.addOns.length > 0 && (
                          <p className="text-muted-foreground text-xs">
                            {item.addOns.map((a) => a.nameSnapshot).join(", ")}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span>{formatPrice(item.lineTotal)}</span>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeCartItem(item.draftId);
                          }}
                        >
                          ×
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!activeOrder && cartItems.length === 0 && (
              <p className="text-muted-foreground text-sm">Select an item from the menu to get started.</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t bg-background px-4 py-3">
        <span className="text-sm font-medium">Total: {formatPrice(runningTotal)}</span>
        <div className="flex items-center gap-2">
          {orderPageStatus === "CONFIRMED" ? (
            <Button onClick={handleMakePayment}>Make payment</Button>
          ) : (
            <>
              <Button variant="outline" onClick={handleFooterCancel}>
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={(orderPageStatus === "DRAFT" && cartItems.length === 0) || isSaving}
              >
                {orderPageStatus === "EDITING" && cartItems.length === 0 ? "Save Changes" : "Submit order"}
              </Button>
            </>
          )}
        </div>
      </div>

      <MenuItemDetailDialog
        key={itemDialogKey}
        open={!!dialogTarget}
        onOpenChange={(open) => !open && setDialogTarget(null)}
        item={dialogTarget?.item ?? null}
        addOns={addOns ?? []}
        initial={dialogTarget?.mode !== "add" ? dialogTarget?.initial : undefined}
        confirmLabel={dialogTarget?.mode === "add" ? "Add to cart" : "Save changes"}
        onConfirm={handleDialogConfirm}
      />

      <RemarkConfirmDialog
        open={!!deletingItem}
        onOpenChange={(open) => !open && setDeletingItem(null)}
        title={`Delete ${deletingItem?.nameSnapshot ?? "item"}?`}
        description="This removes the item from the order. Please provide a reason."
        confirmLabel="Delete item"
        isSubmitting={removeOrderItem.isPending}
        onConfirm={confirmRemoveItem}
      />

      {activeOrder && currentUser && (
        <PaymentDialog
          open={paymentDialogOpen}
          onOpenChange={setPaymentDialogOpen}
          order={activeOrder}
          currentUserId={currentUser.id}
          onSettled={handlePaymentSettled}
        />
      )}

      <RemarkConfirmDialog
        open={cancelOrderDialogOpen}
        onOpenChange={setCancelOrderDialogOpen}
        title="Delete this order?"
        description="This cancels the entire order and frees up the table. Please provide a reason."
        confirmLabel="Delete order"
        isSubmitting={cancelOrder.isPending}
        onConfirm={confirmCancelOrder}
      />

      <AlertDialog open={discardAlertOpen} onOpenChange={setDiscardAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard {cartItems.length} unsaved item(s)?</AlertDialogTitle>
            <AlertDialogDescription>
              These items haven&apos;t been saved yet and will be lost if you leave.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDiscard}>Discard</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
