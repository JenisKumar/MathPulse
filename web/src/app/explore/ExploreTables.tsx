"use client";
import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";
import { DataTable } from "@/components/DataTable";
import { PersonName } from "@/components/PersonName";
import { Badge, Card, CardBody, CardHeader } from "@/components/ui";
import type { PersonCard } from "@/lib/data";
import { CLASS_LABEL } from "@/lib/format";

export type SourceRow = {
  source_id: string;
  title: string;
  date: string;
  platform: string;
  source_type: string;
  source_tier: string;
  paywalled: boolean;
  author_person_id: string;
  author_name: string;
  voices: number;
  people: string[];
};

export type PersonRow = {
  person_id: string;
  name: string;
  affiliation: string;
  person_class: string;
  coi: boolean;
  voices: number;
  source_ids: string[];
};

const sc = createColumnHelper<SourceRow>();
const pc = createColumnHelper<PersonRow>();

export function ExploreTables({
  sources,
  people,
  cards,
}: {
  sources: SourceRow[];
  people: PersonRow[];
  cards: Record<string, PersonCard>;
}) {
  const sourceCols = useMemo(
    () => [
      sc.accessor("source_id", { header: "ID" }),
      sc.accessor("title", {
        header: "Title",
        cell: (c) => (
          <Link className="link" href={`/sources/${c.row.original.source_id}/`}>
            {c.getValue()}
          </Link>
        ),
      }),
      sc.accessor("date", { header: "Date" }),
      sc.accessor("platform", { header: "Platform" }),
      sc.accessor("source_tier", {
        header: "Source tier",
        cell: (c) => (
          <span className="flex gap-1">
            <Badge>{c.getValue()}</Badge>
            {c.row.original.paywalled && <Badge tone="medium">abstract</Badge>}
          </span>
        ),
      }),
      sc.accessor("author_name", {
        header: "Author",
        cell: (c) => <PersonName person={cards[c.row.original.author_person_id]} fallback={c.getValue()} />,
      }),
      sc.accessor("people", {
        header: "Voices",
        enableSorting: false,
        cell: (c) => (
          <div className="flex max-w-md flex-wrap gap-x-2">
            {c.getValue().map((pid) => (
              <PersonName key={pid} person={cards[pid]} fallback={pid} />
            ))}
          </div>
        ),
      }),
    ],
    [cards],
  );
  const peopleCols = useMemo(
    () => [
      pc.accessor("name", { header: "Name", cell: (c) => <PersonName person={cards[c.row.original.person_id]} /> }),
      pc.accessor("person_class", {
        header: "Class",
        cell: (c) => (
          <Badge tone={c.getValue() === "mathematician" ? "high" : "neutral"}>{CLASS_LABEL[c.getValue()] ?? c.getValue()}</Badge>
        ),
      }),
      pc.accessor("affiliation", { header: "Affiliation" }),
      pc.accessor("coi", { header: "COI", cell: (c) => (c.getValue() ? <Badge tone="low">yes</Badge> : "") }),
      pc.accessor("voices", { header: "Voices" }),
      pc.accessor("source_ids", {
        header: "Sources",
        enableSorting: false,
        cell: (c) => (
          <div className="flex flex-wrap gap-x-2">
            {c.getValue().map((s) => (
              <Link key={s} className="link" href={`/sources/${s}/`}>
                {s}
              </Link>
            ))}
          </div>
        ),
      }),
    ],
    [cards],
  );
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader title={`Sources (${sources.length})`} />
        <CardBody>
          <DataTable data={sources} columns={sourceCols} searchPlaceholder="Search sources…" />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={`People and organisations (${people.length})`} />
        <CardBody>
          <DataTable data={people} columns={peopleCols} searchPlaceholder="Search people…" />
        </CardBody>
      </Card>
    </div>
  );
}
