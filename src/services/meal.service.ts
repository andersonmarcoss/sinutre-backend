import { prisma } from '../prisma';
import { CreateMealDTO, UpdateMealDTO } from '../dto/mealDTO';
import { MealSummaryDTO } from '../dto/mealSummaryDTO';
import { HttpError } from '../middlewares/error.middleware';
import { Food, Prisma } from '@prisma/client';

export async function listMeals(userId: number): Promise<MealSummaryDTO[]> {
  const meals = await prisma.meal.findMany({
    where: { userId },
    include: {
      foods: {
        include: {
          food: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return meals.map((meal) => {
    const totals = meal.foods.reduce(
      (acc, item) => {
        acc.grams += item.foodG;
        acc.calories += item.calories;
        acc.carbs += item.carbs;
        acc.proteins += item.protein;
        acc.fats += item.fat;
        return acc;
      },
      { grams: 0, calories: 0, carbs: 0, proteins: 0, fats: 0 },
    );

    return {
      id: meal.id,
      name: meal.description,
      type: meal.type,
      createdAt: meal.createdAt,
      eatTime: meal.eatTime,
      totals,
      items: meal.foods,
    };
  });
}

async function findOwnedMeal(
  tx: Prisma.TransactionClient,
  userId: number,
  mealId: number,
) {
  const meal = await tx.meal.findFirst({
    where: { id: mealId, userId },
  });

  if (!meal) {
    throw new HttpError(404, 'Refeição não encontrada.');
  }

  return meal;
}

function consolidateItems(items: CreateMealDTO['items']) {
  const gramsByFoodId = new Map<number, number>();
  for (const item of items) {
    gramsByFoodId.set(
      item.foodId,
      (gramsByFoodId.get(item.foodId) ?? 0) + item.grams,
    );
  }
  return Array.from(gramsByFoodId, ([foodId, grams]) => ({ foodId, grams }));
}

async function fetchOwnedFoodsOrThrow(
  tx: Prisma.TransactionClient,
  userId: number,
  uniqueItems: { foodId: number; grams: number }[],
) {
  const foods = await tx.food.findMany({
    where: {
      id: { in: uniqueItems.map((i) => i.foodId) },
      userId,
    },
  });

  if (foods.length !== uniqueItems.length) {
    throw new HttpError(404, 'Alimento não encontrado.');
  }

  return foods;
}

function buildMealFoodsData(
  mealId: number,
  uniqueItems: { foodId: number; grams: number }[],
  foods: Food[],
) {
  return uniqueItems.map((item) => {
    const food = foods.find((f) => f.id === item.foodId)!;
    return {
      mealId,
      foodId: food.id,
      foodG: item.grams,
      calories: (food.caloriesPer100g * item.grams) / 100,
      carbs: (food.carbsPer100g * item.grams) / 100,
      protein: (food.proteinPer100g * item.grams) / 100,
      fat: (food.fatPer100g * item.grams) / 100,
    };
  });
}

export async function createMeal(userId: number, data: CreateMealDTO) {
  const uniqueItems = consolidateItems(data.items);

  return prisma.$transaction(async (tx) => {
    const foods = await fetchOwnedFoodsOrThrow(tx, userId, uniqueItems);

    const meal = await tx.meal.create({
      data: {
        type: data.type,
        eatTime: new Date(data.eatTime),
        description: data.description ?? null,
        userId,
      },
    });

    await tx.mealFood.createMany({
      data: buildMealFoodsData(meal.id, uniqueItems, foods),
    });

    return meal;
  });
}

export async function updateMeal(
  userId: number,
  mealId: number,
  data: UpdateMealDTO,
) {
  const uniqueItems = consolidateItems(data.items);

  return prisma.$transaction(async (tx) => {
    await findOwnedMeal(tx, userId, mealId);

    const foods = await fetchOwnedFoodsOrThrow(tx, userId, uniqueItems);

    const meal = await tx.meal.update({
      where: { id: mealId },
      data: {
        type: data.type,
        eatTime: new Date(data.eatTime),
        description: data.description ?? null,
      },
    });

    await tx.mealFood.deleteMany({
      where: { mealId },
    });

    await tx.mealFood.createMany({
      data: buildMealFoodsData(mealId, uniqueItems, foods),
    });

    return meal;
  });
}

export async function deleteMeal(userId: number, mealId: number) {
  return prisma.$transaction(async (tx) => {
    await findOwnedMeal(tx, userId, mealId);

    await tx.mealFood.deleteMany({
      where: { mealId },
    });

    await tx.meal.delete({
      where: { id: mealId },
    });
  });
}