"use client";
import { useEffect, useMemo, useState } from "react";
import {
  ChefHat,
  Flame,
  Timer,
  CheckCheck,
  Search,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import StatCard from "@/components/StatCard";
import {
  KOrder,
  OrderStatus,
} from "@/types/chef-types";
import ChefCard from "@/components/ChefCard";
import { Card, CardContent } from "@/components/ui/card";
import {
  useFetchOrdersTableWise,
  useUpdateOrderStatus,
  useUpdateItemOrderStatus,
} from "@/client/hooks/useOrder";
import { getNextStatus } from "@/utils/utils";
import { useProfile } from "@/client/hooks/useAuth";
import { useSearchParams } from "next/navigation";
import { UserRole } from "@/types/types";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePendingOrderAlert } from "@/components/PendingOrderAlertProvider";

function transformOrders(data: any[]): KOrder[] {
  return data.map((table) => ({
    id: table.tableId,
    orderId: table.orders?.[0]?.orderId,
    table: table.tableName,
    orderNumber: table.orders?.[0]?.orderNumber || "",
    placedAt: table.orders?.[0]?.createdAt || "",
    status: table.orders?.[0]?.orderStatus || "PENDING",

    items: table.orders.flatMap((order: any) =>
      order.items.map((item: any) => ({
        id: item.orderItemId,
        name: item.menuItem?.name || "Item",
        qty: item.quantity,
        note: item.notes || "",
        status: item.orderItemStatus,
        isCancelled: item.isCancelled ?? false,
      })),
    ),
  }));
}

export default function OrderItemStatusManagementPage() {
  const [query, setQuery] = useState("");
  const [orderPage, setOrderPage] = useState(1);
  const [orderPageSize, setOrderPageSize] = useState(20);
  const [typeFilter, setTypeFilter] = useState<
    "all" | "DINE_IN" | "TAKEAWAY" | "DELIVERY"
  >("all");
  const [serverStatusFilter, setServerStatusFilter] = useState<
    "all" | OrderStatus
  >("all");
  const {
    data: TableWiseOrders,
    isLoading: isTableWiseLoading,
    isError: isTableWiseError,
    refetch,
  } = useFetchOrdersTableWise(orderPage, orderPageSize, query, {
    status: serverStatusFilter === "all" ? undefined : serverStatusFilter,
    orderType: typeFilter === "all" ? undefined : typeFilter,
    latestOrder: true,
  });
  const {
    mutateAsync: updateStatus,
    isPending,
    isError,
  } = useUpdateItemOrderStatus();
  const { mutateAsync: updateOrderStatus } = useUpdateOrderStatus();
  const [bumpingTableId, setBumpingTableId] = useState<number | null>(null);
  const searchParams = useSearchParams();

  const tableToken = searchParams?.get("tableToken");

  const { data: profile } = useProfile({ enabled: !tableToken });

  const [orders, setOrders] = useState<KOrder[]>([]);
  const { soundEnabled, toggleAlertSound } = usePendingOrderAlert();

  const [loadingItems, setLoadingItems] = useState<{
    [key: number]: "advance" | "cancel";
  }>({});

  const role = profile?.role?.name as UserRole | undefined;

  useEffect(() => {
    const interval = window.setInterval(() => {
      void refetch();
    }, 50000);

    return () => window.clearInterval(interval);
  }, [refetch]);

  useEffect(() => {
    if (TableWiseOrders) {
      const formatted = transformOrders(TableWiseOrders.data);
      setOrders(formatted);
    }
  }, [TableWiseOrders]);
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");

  const orderTotal = TableWiseOrders?.pagination?.total ?? 0;
  const orderTotalPages = Math.max(
    1,
    TableWiseOrders?.pagination?.totalPages ?? 1,
  );

  useEffect(() => {
    setOrderPage(1);
  }, [query]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (filter !== "all" && o.status !== filter) return false;
      if (!query) return true;
      const q = query.toLowerCase();
      return (
        o.table.toLowerCase().includes(q) ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [orders, filter, query]);

  const totals = useMemo(() => {
    const items = orders.flatMap((o) => o.items);
    return {
      activeOrders: orders.filter((o) => o.status !== "SERVED").length,
      queue: items.filter((i) => i.status !== "SERVED").length,
      preparing: items.filter((i) => i.status === "PREPARING").length,
      ready: items.filter((i) => i.status === "READY").length,
    };
  }, [orders]);

  if (!role) return null;

  const advanceItem = async (orderId: number, itemId: number) => {
    if (!role) {
      toast.error("Role not loaded yet");
      return;
    }

    const order = orders.find((o) => o.id === orderId);
    const item = order?.items.find((i) => i.id === itemId);
    if (!item) return;

    if (item.status === "CANCELLED" || item.isCancelled) {
      toast.error(`${item.name} is cancelled and cannot be forwarded`);
      return;
    }

    const next = getNextStatus(item.status, role);

    if (!next) {
      toast.error(
        `Not allowed: ${role} cannot move ${item.name} from ${item.status}`,
      );
      return;
    }

    if (next === item.status) {
      toast.error(
        `Invalid transition: ${item.status} → ${next} for ${item.name}`,
      );
      return;
    }

    if (next === "CANCELLED") return;

    setLoadingItems((prev) => ({
      ...prev,
      [itemId]: "advance",
    }));

    try {
      await updateStatus({
        orderItemId: item.id,
        status: next,
      });

      toast.success(`${item.name} moved to ${next}`);

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                items: o.items.map((i) =>
                  i.id === itemId ? { ...i, status: next } : i,
                ),
              }
            : o,
        ),
      );
    } catch (err: any) {
      toast.error(err?.message || "Failed to update status");
    } finally {
      setLoadingItems((prev) => {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      });
    }
  };

  const handleCancel = async (itemId: number) => {
    const item = orders.flatMap((o) => o.items).find((i) => i.id === itemId);

    if (!item) return;

    if (loadingItems[itemId]) return;

    if (item.isCancelled || item.status === "CANCELLED") {
      toast.error("Item already cancelled");
      return;
    }

    if (item.status === "COMPLETED") {
      toast.error("Completed item cannot be cancelled");
      return;
    }

    setLoadingItems((prev) => ({
      ...prev,
      [itemId]: "cancel",
    }));

    try {
      await updateStatus({
        orderItemId: itemId,
        status: "CANCELLED",
      });

      toast.success("Item cancelled");

      setOrders((prev) =>
        prev.map((o) => ({
          ...o,
          items: o.items.map((i) =>
            i.id === itemId
              ? { ...i, status: "CANCELLED", isCancelled: true }
              : i,
          ),
        })),
      );
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "Failed to cancel item";

      toast.error(message);
    } finally {
      setLoadingItems((prev) => {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      });
    }
  };

  const bumpAll = (tableId: number) => {
    const order = orders.find((item) => item.id === tableId);
    if (!order) {
      toast.error("Order not found");
      return;
    }

    const next = getNextStatus(order.status, role);
    if (!next) {
      toast.error(
        `${role} cannot move this order forward from ${order.status}`,
      );
      return;
    }

    setBumpingTableId(tableId);
    updateOrderStatus({
      orderId: order.orderId,
      status: next,
      isItemsUpdate: true,
    })
      .then(() => {
        setOrders((prev) =>
          prev.map((item) =>
            item.id === tableId
              ? {
                  ...item,
                  status: next,
                  items: item.items.map((orderItem) =>
                    orderItem.isCancelled
                      ? orderItem
                      : { ...orderItem, status: next },
                  ),
                }
              : item,
          ),
        );
        toast.success(`Order moved to ${next}`);
      })
      .catch(() => {
        toast.error("Failed to update order items");
      })
      .finally(() => {
        setBumpingTableId(null);
      });
  };

  return (
    <div className="">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Order Item Status Management
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Track tickets in real-time and bump items as they progress.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleAlertSound}
            aria-pressed={soundEnabled}
            className="rounded-full"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            {soundEnabled ? "Sound On" : "Sound Off"}
          </Button>
          <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs text-muted-foreground">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Live sync · just now
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          icon={<ChefHat className="h-4 w-4" />}
          label="Active Orders"
          value={totals.activeOrders}
          tint="primary"
        />
        <StatCard
          icon={<Timer className="h-4 w-4" />}
          label="Items in Queue"
          value={totals.queue}
          tint="amber"
        />
        <StatCard
          icon={<Flame className="h-4 w-4" />}
          label="Now Preparing"
          value={totals.preparing}
          tint="emerald"
        />
        <StatCard
          icon={<CheckCheck className="h-4 w-4" />}
          label="Ready to Serve"
          value={totals.ready}
          tint="primary"
        />
      </div>

      <Card className="mt-7 border-border/70 shadow-sm">
        <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 min-w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search table, order # or dish..."
              className="h-10 rounded-full border-border bg-card pl-9"
            />
          </div>

          <Select
            value={typeFilter}
            onValueChange={(value) => setTypeFilter(value as typeof typeFilter)}
          >
            <SelectTrigger className="h-10 w-37.5 rounded-full border-border bg-card px-3 text-xs text-muted-foreground">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="DINE_IN">Dine In</SelectItem>
              <SelectItem value="TAKEAWAY">Takeaway</SelectItem>
              <SelectItem value="DELIVERY">Delivery</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={serverStatusFilter}
            onValueChange={(value) =>
              setServerStatusFilter(value as typeof serverStatusFilter)
            }
          >
            <SelectTrigger className="h-10 w-40 rounded-full border-border bg-card px-3 text-xs text-muted-foreground">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="ACCEPTED">Accepted</SelectItem>
              <SelectItem value="PREPARING">Preparing</SelectItem>
              <SelectItem value="READY">Ready</SelectItem>
              <SelectItem value="SERVED">Served</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            className="h-10 rounded-full px-4 text-xs"
            onClick={() => {
              setQuery("");
              setTypeFilter("all");
              setServerStatusFilter("all");
              setFilter("all");
              setOrderPage(1);
            }}
          >
            Reset
          </Button>
        </CardContent>
      </Card>

      <div className="grid mt-6 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((o) => (
          <ChefCard
            key={o.id}
            order={o}
            onAdvance={(itemId) => advanceItem(o.id, itemId)}
            onCancel={handleCancel}
            loadingItems={loadingItems}
            isBumpAllPending={bumpingTableId === o.id}
            onBumpAll={() => bumpAll(o.id)}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="flex mt-6 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/40 p-16 text-center">
          {isTableWiseLoading ? (
            <>
              <div className="h-14 w-14 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
              <h3 className="mt-4 text-lg font-semibold">
                Loading order items...
              </h3>
            </>
          ) : (
            <>
              <ChefHat className="h-10 w-10 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">
                No tickets match your filter
              </p>
              <p className="text-xs text-muted-foreground">
                Try clearing the search or filter.
              </p>
            </>
          )}
        </div>
      )}

      {TableWiseOrders && orderTotalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm text-muted-foreground">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setOrderPage((page) => Math.max(1, page - 1))}
            disabled={orderPage === 1 || isTableWiseLoading}
            aria-label="Previous orders page"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span>
            Page {orderPage} of {orderTotalPages} ({orderTotal} tables)
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() =>
              setOrderPage((page) => Math.min(orderTotalPages, page + 1))
            }
            disabled={orderPage >= orderTotalPages || isTableWiseLoading}
            aria-label="Next orders page"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <select
            value={orderPageSize}
            onChange={(event) => {
              setOrderPageSize(Number(event.target.value));
              setOrderPage(1);
            }}
            className="h-8 rounded-md border border-border bg-background px-2 text-foreground"
            aria-label="Orders per page"
          >
            {[10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
