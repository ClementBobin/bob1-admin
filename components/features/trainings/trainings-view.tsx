"use client";

import { useEffect, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import { useApiData } from "@/hooks/use-api-data";
import { usePagedQuery } from "@/hooks/use-paged-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable } from "@/components/shared/data-table";
import { ErrorBanner } from "@/components/shared/error-banner";
import { FormSheet, FormSheetFooter } from "@/components/shared/form-sheet";
import { OptionSelect } from "@/components/shared/option-select";
import { Status } from "@/components/shared/status";
import { useFormSheet } from "@/hooks/use-form-sheet";
import { TRAINING_SERIES_FORM_ID, TrainingSeriesForm } from "./training-series-form";
import type { PendingRegistrationDto, TeamDto, TrainingSeriesInput, TrainingSessionDto, VenueDto } from "@/types";

/** Training periods of every team: create a period, answer registrations, cancel a session. Coaches do the same from the app. */
export function TrainingsView() {
  const sheet = useFormSheet<null>();
  const [teams, setTeams] = useState<TeamDto[]>([]);
  const [venues, setVenues] = useState<VenueDto[]>([]);
  const [teamName, setTeamName] = useState("");
  const [showCancelled, setShowCancelled] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    api.teams.all().then(setTeams).catch((cause) => toast.error(errorMessage(cause)));
    api.venues.all().then(setVenues).catch((cause) => toast.error(errorMessage(cause)));
  }, []);

  const teamId = teams.find((t) => t.name === teamName)?.id;
  const query = usePagedQuery((params) => api.trainings.sessions(params), { teamId, includeCancelled: showCancelled || undefined });
  const pending = useApiData<PendingRegistrationDto[]>(() => api.trainings.pending(), []);

  const refresh = async () => {
    await Promise.all([query.reload(), pending.reload()]);
  };

  const create = async (input: TrainingSeriesInput) => {
    try {
      const result = await api.trainings.createSeries(input);
      toast.success(`${result.sessions} entraînement(s) créé(s), l'équipe est prévenue.`);
      sheet.close();
      await refresh();
    } catch (cause) {
      toast.error(errorMessage(cause));
    }
  };

  const decide = async (row: PendingRegistrationDto, confirm: boolean) => {
    setBusy(row.registrationId);
    try {
      await (confirm ? api.trainings.confirm(row.registrationId) : api.trainings.decline(row.registrationId));
      toast.success(confirm ? "Inscription confirmée." : "Inscription refusée.");
      await refresh();
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  };

  const cancel = async (session: TrainingSessionDto) => {
    if (!window.confirm(`Annuler « ${session.title} » du ${formatDateTime(session.startsAtUtc)} ? Les joueurs et leurs parents sont prévenus.`)) return;
    try {
      await api.trainings.cancelSession(session.id, null);
      toast.success("Entraînement annulé.");
      await refresh();
    } catch (cause) {
      toast.error(errorMessage(cause));
    }
  };

  const cancelSeries = async (session: TrainingSessionDto) => {
    if (!session.seriesId) return;
    if (!window.confirm(`Annuler toutes les séances à venir de la période « ${session.title} » ? Les joueurs et leurs parents sont prévenus.`)) return;
    try {
      const result = await api.trainings.cancelSeries(session.seriesId, null);
      toast.success(`${result.cancelled} séance(s) annulée(s).`);
      await refresh();
    } catch (cause) {
      toast.error(errorMessage(cause));
    }
  };

  const pendingRows = pending.data ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Organisation"
        title="Entraînements"
        description="Créez la période d'entraînement d'une équipe (jours, horaire, lieu), répondez aux demandes d'inscription et annulez une séance."
        action={{ label: "Nouvelle période", icon: Plus, onClick: () => sheet.openCreate() }}
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <OptionSelect
          value={teamName}
          onValueChange={setTeamName}
          options={teams.map((t) => t.name)}
          placeholder="Toutes les équipes"
          className="w-64"
          aria-label="Filtrer par équipe"
        />
        {teamName !== "" && (
          <Button variant="ghost" size="sm" onClick={() => setTeamName("")}>Toutes les équipes</Button>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} />
          Afficher les séances annulées
        </label>
      </div>

      <ErrorBanner message={query.error ?? pending.error} />

      {pendingRows.length > 0 && (
        <Card className="mb-5 gap-0 p-0">
          <div className="border-b border-border px-5 py-3 text-sm font-extrabold">À confirmer ({pendingRows.length})</div>
          <ul className="divide-y divide-border">
            {pendingRows.map((row) => (
              <li key={row.registrationId} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <strong className="block truncate">{row.playerName}</strong>
                  <span className="text-[13px] text-muted-foreground">
                    {row.title} · {formatDateTime(row.startsAtUtc)}{row.teamName ? ` · ${row.teamName}` : ""}
                  </span>
                </div>
                <Button size="sm" disabled={busy === row.registrationId} onClick={() => decide(row, true)}><Check /> Confirmer</Button>
                <Button size="sm" variant="outline" disabled={busy === row.registrationId} onClick={() => decide(row, false)}><X /> Refuser</Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <DataTable
        rows={query.items}
        server={{ total: query.total, page: query.page, onPageChange: query.setPage }}
        pageSize={query.pageSize}
        rowKey={(row) => row.id}
        minWidth={980}
        grid="1.1fr 1fr 1.2fr .8fr .9fr 190px"
        emptyMessage={query.loading ? "Chargement des entraînements…" : "Aucun entraînement. Créez une période avec le bouton « Nouvelle période »."}
        columns={[
          {
            key: "when",
            label: "Date",
            render: (row) => (
              <span className="flex flex-col">
                <strong>{formatDateTime(row.startsAtUtc)}</strong>
                <span className="text-[12px] text-muted-foreground">{row.title}</span>
              </span>
            ),
          },
          { key: "team", label: "Équipe", render: (row) => row.teamName ?? "—" },
          { key: "location", label: "Lieu", render: (row) => row.location },
          {
            key: "places",
            label: "Confirmés",
            render: (row) => `${row.confirmedCount}${row.capacity ? ` / ${row.capacity}` : ""}`,
          },
          {
            key: "status",
            label: "État",
            render: (row) =>
              row.status === "Cancelled" ? (
                <Status tone="danger">Annulé</Status>
              ) : row.pendingCount > 0 ? (
                <Status tone="warning">{row.pendingCount} à confirmer</Status>
              ) : (
                <Status tone="success">Prévu</Status>
              ),
          },
          {
            key: "actions",
            label: "",
            render: (row) =>
              row.status === "Cancelled" ? null : (
                <span className="flex gap-1.5">
                  <Button size="xs" variant="outline" onClick={() => cancel(row)}>Annuler</Button>
                  {row.seriesId && <Button size="xs" variant="ghost" onClick={() => cancelSeries(row)}>Toute la période</Button>}
                </span>
              ),
          },
        ]}
      />

      <FormSheet
        open={sheet.open}
        onClose={sheet.close}
        title="Nouvelle période d'entraînement"
        subtitle="Une séance est créée pour chaque jour choisi de la période"
        footer={<FormSheetFooter onCancel={sheet.close} submitLabel="Créer la période" form={TRAINING_SERIES_FORM_ID} />}
      >
        {sheet.open && <TrainingSeriesForm teams={teams} venues={venues} onSave={create} />}
      </FormSheet>
    </>
  );
}
