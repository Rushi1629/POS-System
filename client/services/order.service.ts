import {
  CreateOrderRequest,
  CustomerOrder,
  FetchTableWiseOrdersParams,
  GetOrdersResponseAdminChef,
  KitchenTicketApiResponse,
  KitchenTicketsApiResponse,
} from "@/types/order-types";
import { fetcher } from "../client";

export const createOrder = (data: CreateOrderRequest) =>
  fetcher("/order", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const fetchAllOrders = async (
  tableId?: string,
): Promise<CustomerOrder[]> => {
  const params = new URLSearchParams();
  if (tableId) {
    params.set("tableId", tableId);
  }

  const query = params.toString();
  const res: any = await fetcher(`/order${query ? `?${query}` : ""}`);

  const arr: any[] = Array.isArray(res) ? res : (res?.data ?? []);

  return arr.map((u: any) => ({
    orderId: u.id,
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

export const generateKitchenTicket = async (
  orderId: string | number,
): Promise<KitchenTicketApiResponse> =>
  fetcher(`/order/${orderId}/kitchen-ticket`, {
    method: "POST",
  });

export const fetchKitchenTickets = async (
  orderId: string | number,
): Promise<KitchenTicketsApiResponse> =>
  fetcher(`/order/${orderId}/kitchen-tickets`);

export const fetchKitchenTicketById = async (
  ticketId: string,
): Promise<KitchenTicketApiResponse> =>
  fetcher(`/order/kitchen-ticket/${ticketId}`);
