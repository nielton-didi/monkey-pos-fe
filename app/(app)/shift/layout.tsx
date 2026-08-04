"use client";

import { usePathname, useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TABS = [
  { value: "current", href: "/shift", label: "Current Shift" },
  { value: "history", href: "/shift/history", label: "History" },
] as const;

export default function ShiftLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const activeTab = pathname.startsWith("/shift/history") ? "history" : "current";

  function handleTabChange(value: string) {
    const tab = TABS.find((t) => t.value === value);
    if (tab) router.push(tab.href);
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Cash &amp; Shift</h1>
        <p className="text-muted-foreground text-sm">
          Open/close the cash drawer, log cash in/out, and reconcile the day.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => handleTabChange(String(value))}>
        <TabsList>
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {children}
    </div>
  );
}
