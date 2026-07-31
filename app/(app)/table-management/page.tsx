"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTables } from "@/lib/hooks/use-tables";

export default function TableManagementPage() {
  const { data: tables, isLoading } = useTables();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Table Management</h1>
        <p className="text-muted-foreground text-sm">
          Add, rename, and remove tables and takeaways — full CRUD ships in Phase 2.
        </p>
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
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
