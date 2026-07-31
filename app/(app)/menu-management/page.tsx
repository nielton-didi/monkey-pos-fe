"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAddOns, useMenuItems } from "@/lib/hooks/use-menu";
import type { MenuCategory } from "@/lib/types";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
    amount
  );
}

function CategoryList({ category }: { category: MenuCategory }) {
  const { data: items, isLoading: loadingItems } = useMenuItems();
  const { data: addOns, isLoading: loadingAddOns } = useAddOns();

  const categoryItems = items?.filter((item) => item.category === category);
  const categoryAddOns = addOns?.filter((addOn) => addOn.category === category);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Menu items</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {loadingItems ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : (
            categoryItems?.map((item) => (
              <div key={item.id} className="flex items-center justify-between border-b py-2 last:border-b-0">
                <div>
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-muted-foreground text-xs">{item.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!item.isAvailable && <Badge variant="destructive">Unavailable</Badge>}
                  <Badge variant="outline">
                    {item.pricingType === "FIXED" && item.basePrice !== null
                      ? formatPrice(item.basePrice)
                      : "Variable"}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Add-ons</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {loadingAddOns ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : (
            categoryAddOns?.map((addOn) => (
              <div key={addOn.id} className="flex items-center justify-between border-b py-2 last:border-b-0">
                <p className="text-sm font-medium">{addOn.name}</p>
                <Badge variant="outline">{formatPrice(addOn.price)}</Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function MenuManagementPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Menu Management</h1>
        <p className="text-muted-foreground text-sm">
          Create and edit food/beverage items, pricing, and add-ons — full CRUD ships in Phase 2.
        </p>
      </div>
      <Tabs defaultValue="FOOD">
        <TabsList>
          <TabsTrigger value="FOOD">Food</TabsTrigger>
          <TabsTrigger value="BEVERAGE">Beverages</TabsTrigger>
        </TabsList>
        <TabsContent value="FOOD">
          <CategoryList category="FOOD" />
        </TabsContent>
        <TabsContent value="BEVERAGE">
          <CategoryList category="BEVERAGE" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
