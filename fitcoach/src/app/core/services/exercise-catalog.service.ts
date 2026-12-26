import { Injectable, signal } from '@angular/core';
import { supabase } from '../supabase.client';
import { CatalogExercise, normalizeExerciseName } from '../models/exercise-catalog.model';

@Injectable({ providedIn: 'root' })
export class ExerciseCatalogService {
  private sb = supabase;

  readonly exercises = signal<CatalogExercise[]>([]);
  readonly loading = signal(false);
  private loaded = false;

  async load(force = false): Promise<CatalogExercise[]> {
    if (this.loaded && !force && this.exercises().length > 0) {
      return this.exercises();
    }

    this.loading.set(true);
    try {
      const { data, error } = await this.sb
        .from('exercise_catalog')
        .select('id, coach_id, name, normalized_name, muscle_group, equipment, aliases')
        .order('name', { ascending: true });

      if (error) {
        console.error('[ExerciseCatalogService] Error cargando catálogo:', error.message);
        return this.exercises();
      }

      const mapped = (data ?? []).map((row) => this.mapRow(row));
      this.exercises.set(mapped);
      this.loaded = true;
      return mapped;
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Busca ejercicios en memoria por nombre, aliases y grupo muscular.
   * Prioriza coincidencia exacta / prefijo por nombre y luego aliases.
   */
  search(query: string, limit = 12): CatalogExercise[] {
    const list = this.exercises();
    const normQuery = normalizeExerciseName(query);

    if (!normQuery) {
      return list.slice(0, limit);
    }

    const scored: Array<{ item: CatalogExercise; score: number }> = [];

    for (const item of list) {
      const nameNorm = item.normalizedName || normalizeExerciseName(item.name);
      const muscleNorm = normalizeExerciseName(item.muscleGroup);
      const aliasNorms = (item.aliases ?? []).map((a) => normalizeExerciseName(a));

      let score = 0;
      if (nameNorm === normQuery) {
        score = 100;
      } else if (aliasNorms.includes(normQuery)) {
        score = 95;
      } else if (nameNorm.startsWith(normQuery)) {
        score = 80;
      } else if (aliasNorms.some((a) => a.startsWith(normQuery))) {
        score = 70;
      } else if (nameNorm.includes(normQuery)) {
        score = 60;
      } else if (aliasNorms.some((a) => a.includes(normQuery))) {
        score = 50;
      } else if (muscleNorm.includes(normQuery)) {
        score = 30;
      }

      if (score > 0) {
        scored.push({ item, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'es'));
    return scored.slice(0, limit).map((s) => s.item);
  }

  findExactMatch(name: string): CatalogExercise | null {
    const norm = normalizeExerciseName(name);
    if (!norm) return null;

    return (
      this.exercises().find(
        (ex) =>
          (ex.normalizedName || normalizeExerciseName(ex.name)) === norm ||
          (ex.aliases ?? []).some((a) => normalizeExerciseName(a) === norm)
      ) ?? null
    );
  }

  async createCustomExercise(
    name: string,
    coachId: string,
    opts?: { muscleGroup?: string | null; equipment?: string | null }
  ): Promise<CatalogExercise> {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    if (!cleanName) {
      throw new Error('El nombre del ejercicio es obligatorio');
    }

    const existing = this.findExactMatch(cleanName);
    if (existing) {
      return existing;
    }

    const { data, error } = await this.sb
      .from('exercise_catalog')
      .insert({
        coach_id: coachId,
        name: cleanName,
        muscle_group: opts?.muscleGroup ?? null,
        equipment: opts?.equipment ?? null,
      })
      .select('id, coach_id, name, normalized_name, muscle_group, equipment, aliases')
      .single();

    if (error) {
      // Si otro dispositivo/pestaña creó el mismo ejercicio a la vez (23505), recargar y devolverlo
      if (error.code === '23505') {
        await this.load(true);
        const recovered = this.findExactMatch(cleanName);
        if (recovered) return recovered;
      }
      throw error;
    }

    const created = this.mapRow(data);
    this.exercises.update((list) =>
      [...list, created].sort((a, b) => a.name.localeCompare(b.name, 'es'))
    );
    return created;
  }

  private mapRow(row: any): CatalogExercise {
    return {
      id: row.id,
      coachId: row.coach_id ?? null,
      name: row.name,
      normalizedName: row.normalized_name ?? normalizeExerciseName(row.name),
      muscleGroup: row.muscle_group ?? null,
      equipment: row.equipment ?? null,
      aliases: Array.isArray(row.aliases) ? row.aliases : [],
    };
  }
}

