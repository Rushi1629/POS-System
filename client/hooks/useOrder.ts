import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createOrder,
  fetchAllOrders,
  fetchAllOrdersTableWise,
  fetchKitchenTicketById,
  fetchKitchenTickets,
  generateKitchenTicket,
  updateOrderItemStatus,
  updateOrderStatus,
} from "../services/order.service";
import { FetchTableWiseOrdersParams, GetOrdersResponseAdminChef } from "@/types/order-types";
import { toast } from "sonner";

export const useCreateOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["Orders"] });
      queryClient.invalidateQueries({ queryKey: ["active-orders"] });
      queryClient.invalidateQueries({ queryKey: ["orders-table-wise"] });
    },
    onError: (err) => {
      toast.error("Failed to create order. Please try again.");
    },
  });
};

export const useFetchActiveOrders = (options?: {
  enabled?: boolean;
  refetchInterval?: number;
  tableToken?: string | null;
  tableId?: string | null;
}) => {
  return useQuery({
    queryKey: [
      "active-orders",
      options?.tableToken ?? null,
      options?.tableId ?? null,
    ],
    queryFn: () => fetchAllOrders(options?.tableId ?? undefined),
    refetchOnWindowFocus: false,
    refetchOnMount: "always",
    retry: false,
    staleTime: 0,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval,
  });
};

export const useFetchOrdersTableWise = (
  page = 1,
  limit = 20,
  search = "",
  filters?: { status?: string; orderType?: string; latestOrder?: boolean },
) => {
  const params: FetchTableWiseOrdersParams = {
    page,
    limit,
    search,
    status: filters?.status,
    orderType: filters?.orderType,
    latestOrder: filters?.latestOrder,
  };

  return useQuery<GetOrdersResponseAdminChef>({
    queryKey: [
      "orders-table-wise",
      params.page,
      params.limit,
      params.search,
      params.status,
      params.orderType,
      params.latestOrder,
    ],
    queryFn: () => fetchAllOrdersTableWise(params),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: 0,
  });
};

export const useUpdateItemOrderStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateOrderItemStatus,

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders-table-wise"] });
      queryClient.invalidateQueries({ queryKey: ["active-orders"] });
    },

    onError: (error) => {
      toast.error("Failed to update order item status. Please try again.");
    },
  });
};
export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateOrderStatus,

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders-table-wise"] });
      queryClient.invalidateQueries({ queryKey: ["active-orders"] });
    },

    onError: (error) => {
      toast.error("Failed to update order status. Please try again.");
    },
  });
};

export const useGenerateKitchenTicket = () =>
  useMutation({
    mutationFn: (orderId: string | number) =>
      generateKitchenTicket(orderId),
  });

export const useFetchKitchenTickets = (
  orderId: string | number,
  enabled = true,
) =>
  useQuery({
    queryKey: ["kitchen-tickets", orderId],
    queryFn: () => fetchKitchenTickets(orderId),
    enabled,
    retry: false,
    staleTime: 0,
  });

export const useFetchKitchenTicketById = () =>
  useMutation({
    mutationFn: fetchKitchenTicketById,
  });
