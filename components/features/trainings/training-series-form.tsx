"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { EntityForm } from "@/components/shared/entity-form";
import { FormField } from "@/components/shared/form-field";
import { OptionSelect } from "@/components/shared/option-select";
import { WEEKDAYS, type TeamDto, type TrainingSeriesInput, type VenueDto, type Weekday } from "@/types";

export const TRAINING_SERIES_FORM_ID = "training-series-form";

const DAY_LABELS: Record<Weekday, string> = {
  Monday: "Lun",
  Tuesday: "Mar",
  Wednesday: "Mer",
  Thursday: "Jeu",
  Friday: "Ven",
  Saturday: "Sam",
  Sunday: "Dim",
};

/** The period of a team's training: first and last day, weekdays, start time, duration and location. */
export function TrainingSeriesForm({
  teams,
  venues,
  onSave,
}: {
  teams: TeamDto[];
  venues: VenueDto[];
  onSave: (input: TrainingSeriesInput) => void;
}) {
  const [teamName, setTeamName] = useState(teams.length === 1 ? teams[0].name : "");
  const [title, setTitle] = useState("Entraînement");
  const [venueName, setVenueName] = useState("");
  const [location, setLocation] = useState("");
  const [firstDate, setFirstDate] = useState("");
  const [lastDate, setLastDate] = useState("");
  const [days, setDays] = useState<Weekday[]>([]);
  const [startTime, setStartTime] = useState("18:00");
  const [duration, setDuration] = useState("90");
  const [capacity, setCapacity] = useState("");
  const [notes, setNotes] = useState("");

  const team = teams.find((t) => t.name === teamName);
  const venue = venues.find((v) => v.name === venueName);
  // The team's usual training venue is the default place.
  const defaultVenue = venues.find((v) => v.id === team?.trainingVenueId);
  const toggle = (day: Weekday) => setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]));

  const periodOk = firstDate !== "" && lastDate !== "" && lastDate >= firstDate;
  const valid = team !== undefined && title.trim() !== "" && periodOk && days.length > 0 && Number(duration) >= 15 && Number(duration) <= 300;

  return (
    <EntityForm
      id={TRAINING_SERIES_FORM_ID}
      onSubmit={() => {
        if (!team || !valid) return;
        onSave({
          teamId: team.id,
          title: title.trim(),
          venueId: venue?.id ?? (location.trim() === "" ? defaultVenue?.id ?? null : null),
          location: location.trim() === "" ? null : location.trim(),
          firstDate,
          lastDate,
          days: WEEKDAYS.filter((d) => days.includes(d)),
          startTime: `${startTime}:00`,
          durationMinutes: Number(duration),
          capacity: capacity.trim() === "" ? null : Number(capacity),
          notes: notes.trim() === "" ? null : notes.trim(),
        });
      }}
    >
      <FormField label="Équipe" full>
        {(id) => (
          <OptionSelect id={id} value={teamName} onValueChange={setTeamName} options={teams.map((t) => t.name)} placeholder="Choisir une équipe" />
        )}
      </FormField>
      <FormField label="Intitulé" full>
        {(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={100} />}
      </FormField>
      <FormField label="Du">
        {(id) => <Input id={id} type="date" value={firstDate} onChange={(e) => setFirstDate(e.target.value)} required />}
      </FormField>
      <FormField label="Au (inclus)">
        {(id) => <Input id={id} type="date" value={lastDate} min={firstDate} onChange={(e) => setLastDate(e.target.value)} required />}
      </FormField>
      <div className="col-span-full">
        <span className="mb-1.5 block text-[11px] font-bold text-muted-foreground">Jours de la semaine</span>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map((day) => (
            <Button key={day} type="button" size="sm" variant={days.includes(day) ? "default" : "outline"} onClick={() => toggle(day)} aria-pressed={days.includes(day)}>
              {DAY_LABELS[day]}
            </Button>
          ))}
        </div>
      </div>
      <FormField label="Heure de début">
        {(id) => <Input id={id} type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />}
      </FormField>
      <FormField label="Durée (minutes)">
        {(id) => <Input id={id} type="number" min={15} max={300} value={duration} onChange={(e) => setDuration(e.target.value)} required />}
      </FormField>
      <FormField label="Lieu enregistré" full>
        {(id) => (
          <OptionSelect
            id={id}
            value={venueName}
            onValueChange={(value) => { setVenueName(value); setLocation(""); }}
            options={venues.map((v) => v.name)}
            placeholder={defaultVenue ? `Par défaut : ${defaultVenue.name}` : "Choisir un lieu"}
          />
        )}
      </FormField>
      <FormField label="…ou lieu libre (adresse, salle)" full>
        {(id) => <Input id={id} value={location} maxLength={200} onChange={(e) => { setLocation(e.target.value); setVenueName(""); }} placeholder="Remplace le lieu enregistré" />}
      </FormField>
      <FormField label="Places (facultatif)">
        {(id) => <Input id={id} type="number" min={1} max={100} value={capacity} onChange={(e) => setCapacity(e.target.value)} />}
      </FormField>
      <FormField label="Infos pour les joueurs" full>
        {(id) => <Textarea id={id} value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} />}
      </FormField>
      {!valid && (
        <p className="col-span-full text-[12px] text-muted-foreground">
          Équipe, période valide, au moins un jour et une durée entre 15 et 300 minutes sont nécessaires.
        </p>
      )}
    </EntityForm>
  );
}
