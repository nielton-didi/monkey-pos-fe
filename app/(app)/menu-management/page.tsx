"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  useAddOns,
  useMenuGroups,
  useMenuItems,
  useRemoveAddOn,
  useRemoveMenuGroup,
  useRemoveMenuItem,
  useUpdateMenuItem,
} from "@/lib/hooks/use-menu";
import { useSessionStore } from "@/lib/store/session-store";
import { MenuItemFormDialog } from "./menu-item-form-dialog";
import { AddOnFormDialog } from "./add-on-form-dialog";
import { GroupFormDialog } from "./group-form-dialog";
import type { AddOn, MenuCategory, MenuGroup, MenuItem } from "@/lib/types";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(amount);
}

function CategoryPanel({ category }: { category: MenuCategory }) {
  const { data: items, isLoading: loadingItems } = useMenuItems();
  const { data: addOns, isLoading: loadingAddOns } = useAddOns();
  const { data: groups, isLoading: loadingGroups } = useMenuGroups();
  const updateMenuItem = useUpdateMenuItem();
  const removeMenuItem = useRemoveMenuItem();
  const removeAddOn = useRemoveAddOn();
  const removeGroup = useRemoveMenuGroup();

  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);

  const [addOnDialogOpen, setAddOnDialogOpen] = useState(false);
  const [editingAddOn, setEditingAddOn] = useState<AddOn | null>(null);
  const [deletingAddOn, setDeletingAddOn] = useState<AddOn | null>(null);

  const [groupDialogOpen, setGroupDialogOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<MenuGroup | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<MenuGroup | null>(null);

  const categoryItems = items?.filter((item) => item.category === category) ?? [];
  const categoryAddOns = addOns?.filter((addOn) => addOn.category === category);
  const categoryGroups = (groups ?? [])
    .filter((g) => g.category === category)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const ungroupedItems = categoryItems.filter((item) => !item.groupId);

  function openCreateItem() {
    setEditingItem(null);
    setItemDialogOpen(true);
  }

  function openEditItem(item: MenuItem) {
    setEditingItem(item);
    setItemDialogOpen(true);
  }

  async function toggleItemAvailability(item: MenuItem) {
    try {
      await updateMenuItem.mutateAsync({ id: item.id, input: { isAvailable: !item.isAvailable } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  async function confirmDeleteItem() {
    if (!deletingItem) return;
    try {
      await removeMenuItem.mutateAsync(deletingItem.id);
      toast.success(`${deletingItem.name} removed`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setDeletingItem(null);
    }
  }

  function openCreateAddOn() {
    setEditingAddOn(null);
    setAddOnDialogOpen(true);
  }

  function openEditAddOn(addOn: AddOn) {
    setEditingAddOn(addOn);
    setAddOnDialogOpen(true);
  }

  async function confirmDeleteAddOn() {
    if (!deletingAddOn) return;
    try {
      await removeAddOn.mutateAsync(deletingAddOn.id);
      toast.success(`${deletingAddOn.name} removed`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setDeletingAddOn(null);
    }
  }

  function openCreateGroup() {
    setEditingGroup(null);
    setGroupDialogOpen(true);
  }

  function openEditGroup(group: MenuGroup) {
    setEditingGroup(group);
    setGroupDialogOpen(true);
  }

  async function confirmDeleteGroup() {
    if (!deletingGroup) return;
    try {
      await removeGroup.mutateAsync(deletingGroup.id);
      toast.success(`${deletingGroup.name} removed`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setDeletingGroup(null);
    }
  }

  const affectedItemCount = deletingGroup
    ? categoryItems.filter((item) => item.groupId === deletingGroup.id).length
    : 0;

  function renderItemRow(item: MenuItem) {
    return (
      <div key={item.id} className="flex items-center justify-between border-b py-2 last:border-b-0">
        <div>
          <p className="text-sm font-medium">{item.name}</p>
          <p className="text-muted-foreground text-xs">{item.description}</p>
          {item.variants.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {item.variants.map((variant) => (
                <Badge key={variant.id} variant="secondary" className="text-xs">
                  {variant.name}
                  {variant.priceDelta !== 0
                    ? ` ${variant.priceDelta > 0 ? "+" : ""}${formatPrice(variant.priceDelta)}`
                    : ""}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline">
            {item.pricingType === "FIXED" && item.basePrice !== null ? formatPrice(item.basePrice) : "Variable"}
          </Badge>
          <div className="flex items-center gap-2">
            <Switch checked={item.isAvailable} onCheckedChange={() => toggleItemAvailability(item)} />
            <span className="text-muted-foreground text-xs">
              {item.isAvailable ? "Available" : "Unavailable"}
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={() => openEditItem(item)}>
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={() => setDeletingItem(item)}>
            Remove
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-sm">Groups</CardTitle>
          <Button size="sm" onClick={openCreateGroup}>
            Add group
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {loadingGroups ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : categoryGroups.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No groups yet. Create one to organize menu items, e.g. Rice, Noodle, Pasta.
            </p>
          ) : (
            categoryGroups.map((group) => (
              <div key={group.id} className="flex items-center justify-between border-b py-2 last:border-b-0">
                <p className="text-sm font-medium">{group.name}</p>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEditGroup(group)}>
                    Rename
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setDeletingGroup(group)}>
                    Remove
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-sm">Menu items</CardTitle>
          <Button size="sm" onClick={openCreateItem}>
            Add item
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {loadingItems ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : (
            <>
              {categoryGroups.map((group) => {
                const groupItems = categoryItems.filter((item) => item.groupId === group.id);
                if (groupItems.length === 0) return null;
                return (
                  <div key={group.id}>
                    <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">
                      {group.name}
                    </p>
                    <div className="flex flex-col">{groupItems.map(renderItemRow)}</div>
                  </div>
                );
              })}
              {ungroupedItems.length > 0 && (
                <div>
                  {categoryGroups.length > 0 && (
                    <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">
                      Ungrouped
                    </p>
                  )}
                  <div className="flex flex-col">{ungroupedItems.map(renderItemRow)}</div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-sm">Add-ons</CardTitle>
          <Button size="sm" onClick={openCreateAddOn}>
            Add add-on
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {loadingAddOns ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : (
            categoryAddOns?.map((addOn) => (
              <div key={addOn.id} className="flex items-center justify-between border-b py-2 last:border-b-0">
                <p className="text-sm font-medium">{addOn.name}</p>
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{formatPrice(addOn.price)}</Badge>
                  {!addOn.isAvailable && <Badge variant="destructive">Unavailable</Badge>}
                  <Button variant="outline" size="sm" onClick={() => openEditAddOn(addOn)}>
                    Edit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setDeletingAddOn(addOn)}>
                    Remove
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <MenuItemFormDialog
        open={itemDialogOpen}
        onOpenChange={setItemDialogOpen}
        item={editingItem}
        defaultCategory={category}
      />
      <AddOnFormDialog
        open={addOnDialogOpen}
        onOpenChange={setAddOnDialogOpen}
        addOn={editingAddOn}
        defaultCategory={category}
      />
      <GroupFormDialog
        open={groupDialogOpen}
        onOpenChange={setGroupDialogOpen}
        category={category}
        group={editingGroup}
      />

      <AlertDialog open={!!deletingItem} onOpenChange={(open) => !open && setDeletingItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deletingItem?.name}?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the menu item.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteItem} disabled={removeMenuItem.isPending}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deletingAddOn} onOpenChange={(open) => !open && setDeletingAddOn(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deletingAddOn?.name}?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the add-on.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteAddOn} disabled={removeAddOn.isPending}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deletingGroup} onOpenChange={(open) => !open && setDeletingGroup(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deletingGroup?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {affectedItemCount > 0
                ? `${affectedItemCount} item(s) in this group will become ungrouped.`
                : "This group has no items in it."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteGroup} disabled={removeGroup.isPending}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function MenuManagementPage() {
  const currentUser = useSessionStore((state) => state.currentUser);

  if (currentUser && currentUser.role === "CASHIER") {
    return (
      <p className="text-muted-foreground text-sm">
        You don&apos;t have access to this page.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Menu Management</h1>
        <p className="text-muted-foreground text-sm">
          Create and edit food/beverage items, groups, pricing, variants, and add-ons.
        </p>
      </div>
      <Tabs defaultValue="FOOD">
        <TabsList>
          <TabsTrigger value="FOOD">Food</TabsTrigger>
          <TabsTrigger value="BEVERAGE">Beverages</TabsTrigger>
        </TabsList>
        <TabsContent value="FOOD">
          <CategoryPanel category="FOOD" />
        </TabsContent>
        <TabsContent value="BEVERAGE">
          <CategoryPanel category="BEVERAGE" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
