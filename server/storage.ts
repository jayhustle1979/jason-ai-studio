import {
  references, generations,
  type Reference, type InsertReference,
  type Generation, type InsertGeneration,
} from "@shared/schema";

export interface IStorage {
  // References
  getReferences(): Promise<Reference[]>;
  getReference(id: number): Promise<Reference | undefined>;
  createReference(ref: InsertReference): Promise<Reference>;
  updateReference(id: number, data: Partial<InsertReference>): Promise<Reference | undefined>;
  deleteReference(id: number): Promise<boolean>;
  setDefaultReference(id: number): Promise<void>;

  // Generations
  getGenerations(): Promise<Generation[]>;
  createGeneration(gen: InsertGeneration): Promise<Generation>;
  deleteGeneration(id: number): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private refs: Map<number, Reference> = new Map();
  private gens: Map<number, Generation> = new Map();
  private refIdCounter = 1;
  private genIdCounter = 1;

  async getReferences(): Promise<Reference[]> {
    return Array.from(this.refs.values()).sort((a, b) =>
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async getReference(id: number): Promise<Reference | undefined> {
    return this.refs.get(id);
  }

  async createReference(data: InsertReference): Promise<Reference> {
    const ref: Reference = {
      ...data,
      id: this.refIdCounter++,
      createdAt: new Date(),
    };
    this.refs.set(ref.id, ref);
    return ref;
  }

  async updateReference(id: number, data: Partial<InsertReference>): Promise<Reference | undefined> {
    const existing = this.refs.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...data };
    this.refs.set(id, updated);
    return updated;
  }

  async deleteReference(id: number): Promise<boolean> {
    return this.refs.delete(id);
  }

  async setDefaultReference(id: number): Promise<void> {
    for (const [rid, ref] of this.refs) {
      this.refs.set(rid, { ...ref, isDefault: rid === id });
    }
  }

  async getGenerations(): Promise<Generation[]> {
    return Array.from(this.gens.values()).sort((a, b) =>
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async createGeneration(data: InsertGeneration): Promise<Generation> {
    const gen: Generation = {
      ...data,
      id: this.genIdCounter++,
      createdAt: new Date(),
    };
    this.gens.set(gen.id, gen);
    return gen;
  }

  async deleteGeneration(id: number): Promise<boolean> {
    return this.gens.delete(id);
  }
}

export const storage = new MemStorage();
