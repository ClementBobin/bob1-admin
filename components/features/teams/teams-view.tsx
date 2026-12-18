"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { FILTER_ALL, TEAM_STATUS_OPTIONS, statusTone } from "@/lib/constants";
import { fullName } from "@/lib/utils";
import { useApiData } from "@/hooks/use-api-data";
import { usePagedQuery } from "@/hooks/use-paged-query";
import { useFormSheet } from "@/hooks/use-form-sheet";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable } from "@/components/shared/data-table";
import { ErrorBanner } from "@/components/shared/error-banner";
import { Filters } from "@/components/shared/filters";
import { FormSheet, FormSheetFooter } from "@/components/shared/form-sheet";
import { RowActionButton } from "@/components/shared/row-action-button";
import { Status } from "@/components/shared/status";
import { TEAM_FORM_ID, TeamForm } from "./team-form";
import type { DivisionDto, PersonDto, TeamRow, VenueDto } from "@/types";

export function TeamsView() {
  const [rows, setRows] = useState<TeamRow[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(FILTER_ALL.statuses);
  const sheet = useFormSheet<TeamRow>();

  const query = usePagedQuery((params) => api.teams.list(params), {
    search,
    isActive: status === FILTER_ALL.statuses ? undefined : status === "Active",
  });
  const { items: apiTeams, loading, error, reload } = query;
  const { data: apiDivisions } = useApiData<DivisionDto[]>(() => api.divisions.all(), []);
  const { data: apiVenues } = useApiData<VenueDto[]>(() => api.venues.all(), []);
  const { data: apiPeople } = useApiData<PersonDto[]>(() => api.people.all(), []);

  const divisions = apiDivisions ?? [];
  const divisionOptions = divisions.map((division) => division.name);
  const venueOptions = (apiVenues ?? []).map((v) => ({ id: v.id, name: v.name }));
  // An in-app team's coach must have an account with the Staff role: the email tells two people with the same name apart.
  const coachOptions = (apiPeople ?? []).filter((p) => p.isActive && p.roles.includes("Staff")).map((p) => ({ id: p.id, name: `${fullName(p.firstName, p.lastName)} · ${p.email}` }));

  useEffect(() => {
    const names = new Map(divisions.map((division) => [division.id, division.name]));
    const venueNames = new Map((apiVenues ?? []).map((v) => [v.id, v.name]));
    setRows(
      (apiTeams ?? []).map((team) => ({
        id: team.id,
        name: team.name,
        division: names.get(team.divisionId) ?? "—",
        coach: team.coachName ?? "",
        coachUserId: team.coachUserId ?? null,
        usesApp: team.usesApp ?? true,
        logo: team.logoUrl ?? null,
        players: "—",
        status: team.isActive ? "Active" : "Archivée",
        trainingVenueId: team.trainingVenueId ?? null,
        trainingVenueName: team.trainingVenueId ? venueNames.get(team.trainingVenueId) ?? null : null,
      })),
    );
  }, [apiTeams, apiDivisions, apiVenues]);

  const save = async (row: TeamRow) => {
    const division = (apiDivisions ?? []).find((item) => item.name === row.division);
    if (!division) {
      toast.error("Sélectionnez une division existante.");
      return;
    }

    if (row.usesApp && !row.coachUserId) {
      toast.error("Choisissez un coach parmi les membres du staff qui ont un compte.");
      return;
    }

    try {
      const teamData = {
        name: row.name,
        divisionId: division.id,
        // In-app team: the coach is a Staff account. Outside the app: a free name, no account link.
        coachUserId: row.usesApp ? row.coachUserId : null,
        coachName: row.usesApp ? null : row.coach.trim() || null,
        usesApp: row.usesApp,
        logoUrl: row.logo || undefined,
        isActive: row.status === "Active",
        trainingVenueId: row.trainingVenueId || undefined,
      };
      if (sheet.editing) await api.teams.update(row.id, teamData);
      else await api.teams.create(teamData);
      await reload();
      toast.success(sheet.editing ? "L'équipe a été mise à jour." : "L'équipe a été créée.");
      sheet.close();
    } catch (cause) {
      toast.error(errorMessage(cause));
    }
  };

  return (
    <>
      <PageHeader
        id="tour-teams-header"
        eyebrow="Référentiels"
        title="Équipes"
        description="Gérez les équipes, coachs, logos et lieux d'entraînement."
        action={{ label: "Créer une équipe", icon: Plus, onClick: sheet.openCreate }}
      />

      <Filters
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Rechercher une équipe, un coach, un lieu…"
        selects={[
          {
            label: "Statut",
            value: status,
            options: [FILTER_ALL.statuses, ...TEAM_STATUS_OPTIONS],
            onChange: setStatus,
          },
        ]}
        onReset={() => {
          setSearch("");
          setStatus(FILTER_ALL.statuses);
        }}
      />

      <ErrorBanner message={error} />

      <DataTable
        id="tour-teams-table"
        rows={rows}
        server={{ total: query.total, page: query.page, onPageChange: query.setPage }}
        pageSize={query.pageSize}
        rowKey={(row) => row.id}
        minWidth={1000}
        grid="1.5fr 1fr 1.2fr 1fr .8fr .9fr 36px"
        emptyMessage={loading ? "Chargement des équipes…" : undefined}
        columns={[
          {
            key: "name",
            label: "Équipe",
            render: (row) => (
              <span className="flex items-center gap-2.5">
                {row.logo ? (
                  <img src={row.logo} alt={row.name} className="size-8 shrink-0 rounded-[9px] object-contain" />
                ) : (
                  <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-green text-[9px] font-extrabold text-brand-foreground">
                    {row.name
                      .split(" ")
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")}
                  </span>
                )}
                <strong className="truncate">{row.name}</strong>
              </span>
            ),
          },
          {
            key: "division",
            label: "Division",
            render: (row) => (
              <span className="rounded-full bg-mint px-2.5 py-1 text-[10.5px] font-bold text-mint-foreground">
                {row.division}
              </span>
            ),
          },
          { key: "coach", label: "Coach", render: (row) => row.coach || "—" },
          {
            key: "trainingVenueName",
            label: "Lieu d'entraînement",
            render: (row) => row.trainingVenueName ?? <span className="text-soft">—</span>,
          },
          {
            key: "usesApp",
            label: "Application",
            render: (row) => <Status tone={row.usesApp ? "success" : "neutral"}>{row.usesApp ? "Utilisée" : "Non utilisée"}</Status>,
          },
          {
            key: "status",
            label: "Statut",
            render: (row) => (
              <Status tone={statusTone(row.status, "neutral")}>{row.status}</Status>
            ),
          },
          {
            key: "actions",
            label: "",
            render: (row) => <RowActionButton onClick={() => sheet.openEdit(row)} />,
          },
        ]}
      />

      <FormSheet
        open={sheet.open}
        onClose={sheet.close}
        title={sheet.editing ? "Modifier l'équipe" : "Créer une équipe"}
        subtitle="Identité et encadrement"
        footer={
          <FormSheetFooter
            onCancel={sheet.close}
            submitLabel={sheet.editing ? "Enregistrer" : "Créer l'équipe"}
            form={TEAM_FORM_ID}
          />
        }
      >
        {sheet.open && (
          <TeamForm
            key={sheet.editing?.id ?? "new"}
            row={sheet.editing}
            divisionOptions={divisionOptions}
            venueOptions={venueOptions}
            coachOptions={coachOptions}
            onSave={save}
          />
        )}
      </FormSheet>
    </>
  );
}
