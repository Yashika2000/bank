import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getMe, getNotifications, getStatement, lookupAccount, type StatementParams } from "../api/endpoints";

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: getMe });

export const useNotifications = () =>
  useQuery({
    queryKey: ["notifications"],
    queryFn: getNotifications,
    refetchInterval: 30_000, // ask again every 30 seconds
  });

export const useStatement = (params: StatementParams) =>
  useQuery({
    queryKey: ["statement", params],
    queryFn: () => getStatement(params),
    placeholderData: keepPreviousData,
  });

export const useLookup = (branch: string, number: string, enabled: boolean) =>
  useQuery({
    queryKey: ["lookup", branch, number],
    queryFn: () => lookupAccount(branch, number),
    enabled,
    staleTime: 60_000,
  });
