import "server-only";
import { cookies } from "next/headers";

export const TOKEN_COOKIE = "token";
export const API_URL = process.env.API_URL || "http://localhost:4000";

export async function getToken() {
  return (await cookies()).get(TOKEN_COOKIE)?.value;
}
