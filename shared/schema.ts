import { pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Reference images (people/subjects to inject into generations)
export const references = pgTable("references", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  label: text("label").notNull(), // Short label, e.g. "Jason", "Tanya"
  imagePath: text("image_path").notNull(), // Server-side path
  imageData: text("image_data").notNull(), // base64 data URL for display
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertReferenceSchema = createInsertSchema(references).omit({
  id: true,
  createdAt: true,
});
export type InsertReference = z.infer<typeof insertReferenceSchema>;
export type Reference = typeof references.$inferSelect;

// Generated images gallery
export const generations = pgTable("generations", {
  id: serial("id").primaryKey(),
  prompt: text("prompt").notNull(),           // original user input
  enhancedPrompt: text("enhanced_prompt").notNull(), // expanded prompt sent to model
  imageData: text("image_data").notNull(),    // base64 data URL
  referenceIds: text("reference_ids").notNull().default(""), // comma-separated ids used
  aspectRatio: text("aspect_ratio").notNull().default("1:1"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertGenerationSchema = createInsertSchema(generations).omit({
  id: true,
  createdAt: true,
});
export type InsertGeneration = z.infer<typeof insertGenerationSchema>;
export type Generation = typeof generations.$inferSelect;
