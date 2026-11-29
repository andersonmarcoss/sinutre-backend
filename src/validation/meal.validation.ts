import { MEAL_CHOICES, MealChoice } from '../constants/enums';
import { CreateMealDTO } from '../dto/mealDTO';
import { HttpError } from '../middlewares/error.middleware';

export function validateMeal(body: unknown): CreateMealDTO {
  if (!body || typeof body !== 'object') {
    throw new HttpError(400, 'Dados inválidos.');
  }

  const raw = body as Record<string, unknown>;
  const fields: Record<string, string> = {};

  if (typeof raw.type !== 'string' || !MEAL_CHOICES.includes(raw.type as MealChoice)) {
    fields.type = 'Selecione uma categoria de refeição válida.';
  }

  let trimmedDescription: string | undefined;
  if (raw.description !== undefined && raw.description !== null) {
    if (typeof raw.description !== 'string') {
      fields.description = 'Descrição inválida.';
    } else {
      const trimmed = raw.description.trim();
      if (trimmed.length > 120) {
        fields.description = 'Descrição deve ter no máximo 120 caracteres.';
      } else if (trimmed.length > 0) {
        trimmedDescription = trimmed;
      }
    }
  }

  if (typeof raw.eatTime !== 'string' || !raw.eatTime.trim()) {
    fields.eatTime = 'Data e horário são obrigatórios.';
  } else {
    const trimmedEatTime = raw.eatTime.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmedEatTime)) {
      fields.eatTime = 'Informe também o horário da refeição.';
    } else if (Number.isNaN(new Date(trimmedEatTime).getTime())) {
      fields.eatTime = 'Data e horário inválidos.';
    }
  }

  const validItems: { foodId: number; grams: number }[] = [];
  if (!Array.isArray(raw.items) || raw.items.length === 0) {
    fields.items = 'Adicione pelo menos um alimento à refeição.';
  } else {
    for (const item of raw.items) {
      if (!item || typeof item !== 'object') {
        fields.items = 'Item inválido na lista de alimentos.';
        break;
      }
      const { foodId, grams } = item as Record<string, unknown>;
      if (typeof foodId !== 'number' || !Number.isInteger(foodId) || foodId <= 0) {
        fields.items = 'Alimento inválido na lista de itens.';
        break;
      }
      if (typeof grams !== 'number' || !Number.isFinite(grams) || grams <= 0 || grams > 10000) {
        fields.items = 'A quantidade em gramas deve estar entre 1 e 10.000 g.';
        break;
      }
      validItems.push({ foodId, grams });
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'Dados inválidos.', fields);
  }

  return {
    type: raw.type as string,
    eatTime: (raw.eatTime as string).trim(),
    description: trimmedDescription,
    items: validItems,
  };
}