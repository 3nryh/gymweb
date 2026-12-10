import { useQuery } from "@tanstack/react-query";
import { meQuery } from "../lib/session";

/** The signed-in user (or null). data is undefined only while the first load is running. */
export function useMe() {
  return useQuery(meQuery);
}
