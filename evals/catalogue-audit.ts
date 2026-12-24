import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { account, profile } from "../src/auth";
import { run } from "../src/commerce";
import { db } from "../src/db";

// Independent of both parsers. Check the candidate pool against the real commerce service.
async function audit() {
  process.env.TWIGGY_EVAL_LOCAL = "1";
  const { rs, ds, close } = await db();
  const samples = JSON.parse(
    readFileSync("data/twiggy_genie_v1/intents.json", "utf8"),
  );
  const table = [];
  try {
    for (const { id, text, profile: p } of samples) {
      const filter = /jain food, gluten free/i.test(text)
        ? { diet: "jain", allergens: ["gluten"] }
        : /paneer biryani/i.test(text)
          ? { query: "paneer biryani", max_price: p.budget / 10 }
          : /chicken biryani/i.test(text)
            ? { query: "chicken biryani", max_price: 250 }
            : /dessert/i.test(text)
              ? { cuisine: "Desserts", max_price: 149.99 }
              : /from /i.test(text)
                ? { query: text.split("from ")[1].split(",")[0] }
                : undefined;
      if (!filter) continue;
      const user = profile.parse({ budget: 500, ...p });
      const token = await account(user);
      const results = await run(token, "search_restaurants", filter);
      assert.ok("restaurants" in results && results.restaurants);
      const matches = results.restaurants.reduce(
        (sum, r) => sum + r.matching_count,
        0,
      );
      const raw = ds.filter((d) => {
        const r = rs.find((r) => r.id === d.restaurant_id)!;
        return (
          r.city === p.city &&
          (!filter.query ||
            (d.name + " " + r.name)
              .toLowerCase()
              .includes(filter.query.toLowerCase())) &&
          (!filter.cuisine || filter.cuisine === r.cuisine)
        );
      });
      const eligible = raw.filter(
        (d) =>
          rs.find((r) => r.id === d.restaurant_id)!.is_open &&
          d.price <= (filter.max_price ?? user.budget) &&
          (p.diet === "nonveg" || d.veg_type === "veg") &&
          (p.diet !== "jain" || d.jain_friendly) &&
          !d.allergens.some((a) => p.allergens.includes(a)),
      );
      assert.equal(
        matches,
        eligible.length,
        "Catalogue/service mismatch on " + id,
      );
      table.push({
        id,
        city: p.city,
        filter,
        cityCandidatesBeforeRestrictions: raw.length,
        eligibleDishes: matches,
        eligibleRestaurants: results.count,
      });
    }
    console.log(JSON.stringify(table, null, 2));
  } finally {
    await close();
  }
}
void audit();
