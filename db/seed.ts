import { db } from "../src/db";
db()
  .then(async (d) => {
    console.log({
      restaurants: d.rs.length,
      dishes: d.ds.length,
      closed: d.rs.filter((r) => !r.is_open).length,
    });
    await d.close();
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
