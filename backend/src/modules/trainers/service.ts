import { and, asc, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { classes, trainers } from "../../db/schema";
import { NotFoundError } from "../../lib/errors";

const trainerColumns = {
  id: trainers.id,
  name: trainers.name,
  bio: trainers.bio,
  specialties: trainers.specialties,
  photoUrl: trainers.photoUrl,
};

export async function listTrainers() {
  return db.select(trainerColumns).from(trainers).orderBy(asc(trainers.name));
}

export async function getTrainer(id: string) {
  const [trainer] = await db.select(trainerColumns).from(trainers).where(eq(trainers.id, id)).limit(1);
  if (!trainer) throw new NotFoundError("Trainer not found");

  const trainerClasses = await db
    .select({
      id: classes.id,
      name: classes.name,
      difficulty: classes.difficulty,
      muscleGroups: classes.muscleGroups,
    })
    .from(classes)
    .where(and(eq(classes.trainerId, id), eq(classes.active, true)))
    .orderBy(asc(classes.name));

  return { ...trainer, classes: trainerClasses };
}
