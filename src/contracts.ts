import { z } from "zod";
import { diet, money } from "./auth";
const id = z.string().min(1).max(128),
  quantity = z.int().min(1).max(100),
  version = { expected_cart_version: z.int().nonnegative().optional() },
  spice = z.int().min(0).max(5).optional();
const filters = {
  query: id.optional(),
  diet: diet.optional(),
  allergens: z.array(id).max(30).optional(),
  max_price: money.optional(),
  min_spice_level: spice,
  max_spice_level: spice,
  max_eta_minutes: z.int().positive().optional(),
};
const item = { cart_item_id: id, ...version };
export const specs = {
  search_restaurants: z.strictObject({
    ...filters,
    city: id.optional(),
    cuisine: id.optional(),
    min_rating: z.number().min(0).max(5).optional(),
    open_only: z.boolean().optional(),
    limit: z.int().positive().max(120).optional(),
    offset: z.int().nonnegative().optional(),
  }),
  get_menu: z.strictObject({
    ...filters,
    restaurant_id: id,
    compatible_only: z.boolean().optional(),
  }),
  add_to_cart: z.strictObject({
    dish_id: id,
    restaurant_id: id.optional(),
    quantity: quantity.optional(),
    ...version,
  }),
  view_cart: z.strictObject({}),
  update_cart_item: z.strictObject({ ...item, quantity }),
  remove_cart_item: z.strictObject(item),
  replace_cart_item: z.strictObject({ ...item, dish_id: id }),
  clear_cart: z.strictObject({ approved: z.literal(true), ...version }),
  set_cart_constraints: z.strictObject({
    budget: money.optional(),
    allergens: z.array(id).max(30).optional(),
    diet: diet.optional(),
    max_eta_minutes: z.int().positive().optional(),
    ...version,
  }),
  preview_order: z.strictObject(version),
  place_order: z.strictObject({
    confirmation_id: id,
    additional_confirmation: z.boolean().optional(),
  }),
  track_order: z.strictObject({ order_id: id }),
  cancel_order: z.strictObject({ order_id: id, reason: id.optional() }),
  list_orders: z.strictObject({}),
};
export type Tool = keyof typeof specs;
export const names = Object.keys(specs) as Tool[];
