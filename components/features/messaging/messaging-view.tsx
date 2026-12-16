"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorBanner } from "@/components/shared/error-banner";
import type { TeamDto } from "@/types";

/**
 * Team chat groups. A group holds the players of a team and its coach; running it again adds the players who joined since.
 * Conversations themselves are read in the mobile app: the admin does not browse private messages.
 */
export function MessagingView() {
  const [teams, setTeams] = useState<TeamDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    api.teams.all().then((all) => setTeams(all.filter((t) => t.isActive))).catch((cause) => setError(errorMessage(cause)));
  }, []);

  const sync = async (team: TeamDto) => {
    setBusy(team.id);
    try {
      await api.messaging.syncTeamGroup(team.id);
      toast.success(`Le groupe « ${team.name} » est à jour.`);
    } catch (cause) {
      toast.error(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Communication"
        title="Messagerie"
        description="Créez le groupe de discussion d'une équipe (joueurs et coach). Les messages se lisent et s'envoient dans l'application ; l'administration ne consulte pas les conversations privées."
      />
      <ErrorBanner message={error} />
      <Card className="gap-0 p-0">
        <ul className="divide-y divide-border">
          {teams.map((team) => (
            <li key={team.id} className="flex items-center gap-3 px-5 py-3">
              <MessageCircle size={16} className="shrink-0 text-soft" />
              <div className="min-w-0 flex-1">
                <strong className="block truncate">{team.name}</strong>
                <span className="text-[13px] text-muted-foreground">{team.coachName ? `Coach : ${team.coachName}` : "Pas de coach"}</span>
              </div>
              <Button size="sm" variant="outline" disabled={busy === team.id} onClick={() => sync(team)}>
                Créer / mettre à jour le groupe
              </Button>
            </li>
          ))}
          {teams.length === 0 && !error && <li className="px-5 py-6 text-sm text-muted-foreground">Aucune équipe active.</li>}
        </ul>
      </Card>
    </>
  );
}
