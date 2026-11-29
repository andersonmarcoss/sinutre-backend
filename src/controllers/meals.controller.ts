import { Request, Response } from 'express';
import * as mealService from '../services/meal.service';
import { parsePositiveId } from '../utils/parseId';
import { validateMeal } from '../validation/meal.validation';

export async function listMeals(req: Request, res: Response) {
  const meals = await mealService.listMeals(req.userId!);
  return res.json(meals);
}

export async function createMeal(req: Request, res: Response) {
  const data = validateMeal(req.body);
  const meal = await mealService.createMeal(req.userId!, data);
  return res.status(201).json(meal);
}

export async function updateMeal(req: Request, res: Response) {
  const mealId = parsePositiveId(req.params.id, 'ID da refeição');
  const data = validateMeal(req.body);
  const meal = await mealService.updateMeal(req.userId!, mealId, data);
  return res.json(meal);
}

export async function deleteMeal(req: Request, res: Response) {
  const mealId = parsePositiveId(req.params.id, 'ID da refeição');
  await mealService.deleteMeal(req.userId!, mealId);
  return res.sendStatus(204);
}