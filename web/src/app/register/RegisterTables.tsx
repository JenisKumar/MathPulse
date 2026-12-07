"use client";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";
import { DataTable } from "@/components/DataTable";
import { Badge, Card, CardBody, CardHeader } from "@/components/ui";

export type RegisterRow = {
  source_id: string;
  title: string;
  author: string;
  public_affiliation: string;
  url: string;
  date: string;
  credibility_tier: string;
  source_type: string;
  platform: string;
  paywalled: boolean;
  event: string;
  verified_voices: number;
};

type Rejected = Record<string, string>;

const rc = createColumnHelper<RegisterRow>();
const jc = createColumnHelper<Rejected>();

export function RegisterTables({ register, rejected }: { register: RegisterRow[]; rejected: Rejected[] }) {
  const regCols = useMemo(
    () => [
      rc.accessor("source_id", { header: "ID" }),
      rc.accessor("title", {
        header: "Title",
        cell: (c) => (
          <Link className="link" href={`/sources/${c.row.original.source_id}/`}>
            {c.getValue()}
          </Link>
        ),
      }),
      rc.accessor("author", { header: "Author" }),
      rc.accessor("public_affiliation", { header: "Public affiliation" }),
      rc.accessor("date", { header: "Date" }),
      rc.accessor("credibility_tier", { header: "Credibility tier" }),
      rc.accessor("platform", { header: "Platform" }),
      rc.accessor("paywalled", { header: "Paywalled", cell: (c) => (c.getValue() ? <Badge tone="medium">abstract only</Badge> : "") }),
      rc.accessor("verified_voices", { header: "Voices" }),
      rc.accessor("url", {
        header: "URL",
        cell: (c) => (
          <a href={c.getValue()} className="link" target="_blank" rel="noreferrer">
            link ↗
          </a>
        ),
      }),
    ],
    [],
  );
  const rejCols = useMemo(
    () => [
      jc.accessor("title", { header: "Title" }),
      jc.accessor("reason", { header: "Reason" }),
      jc.accessor("url", {
        header: "URL",
        cell: (c) => (
          <a href={c.getValue()} className="link break-all" target="_blank" rel="noreferrer">
            {c.getValue()?.slice(0, 60)}
          </a>
        ),
      }),
    ],
    [],
  );
  const paywalled = register.filter((r) => r.paywalled);
  return (
    <>
      <Card>
        <CardHeader title={`Source register (${register.length})`} subtitle="Title, author, public affiliation, URL, date, credibility tier." />
        <CardBody>
          <DataTable data={register} columns={regCols} csvName="mathpulse_register.csv" searchPlaceholder="Search register…" />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={`Paywalled: sources to explore in full (${paywalled.length})`} />
        <CardBody>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {paywalled.map((r) => (
              <li key={r.source_id}>
                <a className="link" href={r.url} target="_blank" rel="noreferrer">
                  {r.title}
                </a>{" "}
                <span className="text-muted-foreground">({r.date})</span>
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={`Rejected or suspicious sources (${rejected.length})`} subtitle="Not credible, anonymous, AI rewrites, login-walled, predating the event, or off-topic." />
        <CardBody>
          <DataTable data={rejected} columns={rejCols} csvName="mathpulse_rejected.csv" searchPlaceholder="Search rejected…" />
        </CardBody>
      </Card>
    </>
  );
}
