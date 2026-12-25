import {
  CreateOrderRequest,
  CustomerOrder,
  FetchTableWiseOrdersParams,
  GetOrdersResponseAdminChef,
} from "@/types/order-types";
import { fetcher } from "../client";

type OrdersResponse = CustomerOrder[] | { data?: CustomerOrder[] };

export const createOrder = (data: CreateOrderRequest) =>
  fetcher("/order", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const fetchAllOrders = async (): Promise<CustomerOrder[]> => {
  const cacheBuster = Date.now();
  const res = (await fetcher(`/order?_=${cacheBuster}`, {
    cache: "no-store",
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
    },
  })) as OrdersResponse;

  const arr = Array.isArray(res) ? res : (res.data ?? []);

  return arr.map((u) => ({
    orderId: u.orderId,
    tableId: u.tableId,
    orderNumber: u.orderNumber,
    orderType: u.orderType,
    orderStatus: u.orderStatus,
    paymentStatus: u.paymentStatus,
    subtotal: u.subtotal,
    taxAmount: u.taxAmount,
    discountAmount: u.discountAmount,
    serviceCharge: u.serviceCharge,
    timeChargeAmount: u.timeChargeAmount,
    totalAmount: u.totalAmount,
    notes: u.notes,
    items: u.items,
  }));
};

export const fetchAllOrdersTableWise = async ({
  page,
  limit,
  search = "",
  status,
  orderType,
  latestOrder,
}: FetchTableWiseOrdersParams): Promise<GetOrdersResponseAdminChef> => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    search,
  });

  if (status && status !== "all") {
    params.set("status", status);
  }
  
  if (latestOrder) {
    params.set("latestOrder", String(latestOrder));
  }

  if (orderType && orderType !== "all") {
    params.set("orderType", orderType);
  }

  const res: GetOrdersResponseAdminChef = await fetcher(
    `/order/table-orders?${params.toString()}`,
  );

  return {
    ...res,
    pagination: res.pagination ?? {
      page,
      limit,
      total: res.data?.length ?? 0,
      totalPages: 1,
    },
  };
};

export const updateOrderItemStatus = async ({
  orderItemId,
  status,
}: {
  orderItemId: number;
  status: string;
}) => {
  const res = await fetcher(`/order/order-item-status`, {
    method: "PATCH",
    body: JSON.stringify({
      orderItemId,
      status,
    }),
  });

  return res;
};
export const updateOrderStatus = async ({
  orderId,
  status,
  isItemsUpdate,
}: {
  orderId: string | number;
  status: string;
  isItemsUpdate?: boolean;
}) => {
  const res = await fetcher(`/order/order-status`, {
    method: "PATCH",
    body: JSON.stringify({
      orderId,
      status,
      ...(isItemsUpdate !== undefined && { isItemsUpdate }),
    }),
  });

  return res;
};
