import type { Metadata } from "next";
import { LogView } from "./view";

export const metadata: Metadata = { title: "Log de acessos" };
export const dynamic = "force-dynamic";

export default function Log({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <LogView searchParams={searchParams} base="/admin/log" />;
}
