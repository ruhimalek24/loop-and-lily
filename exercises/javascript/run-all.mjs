// Runs all five exercises in order: `npm run exercises`
const files = ["01-variables", "02-functions", "03-arrays", "04-objects", "05-async-await"];

for (const file of files) {
  console.log(`\n========== ${file} ==========`);
  await import(`./${file}.mjs`);
}
