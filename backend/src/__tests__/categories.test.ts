import assert from "node:assert/strict";
import { validateEvent } from "../constants/validation";
import { CATEGORIES, CATEGORY_OPTIONS, pickCharacter, resolveCategoryId } from "../game/characters";

function withRandom(values: number[], run: () => void): void {
  const originalRandom = Math.random;
  Math.random = () => values.shift() ?? 0;
  try {
    run();
  } finally {
    Math.random = originalRandom;
  }
}

const famous = CATEGORIES.find(category => category.id === "famous")!;
const animals = CATEGORIES.find(category => category.id === "animals")!;

assert.deepEqual(CATEGORY_OPTIONS.map(option => option.id), ["famous", "animals", "random"]);
assert(CATEGORY_OPTIONS.every(option => !("characters" in option)));

withRandom([0], () => {
  assert.equal(pickCharacter("famous"), famous.characters[0]);
});
withRandom([0.99], () => {
  assert.equal(pickCharacter("animals"), animals.characters[animals.characters.length - 1]);
});
withRandom([0.99, 0], () => {
  assert.equal(pickCharacter("random"), animals.characters[0]);
});
withRandom([0, 0], () => {
  assert.equal(pickCharacter("random"), famous.characters[0]);
});
withRandom([0], () => {
  assert.equal(pickCharacter("removed-category"), famous.characters[0]);
});
withRandom([0], () => {
  assert.equal(pickCharacter(undefined), famous.characters[0]);
});

assert.equal(resolveCategoryId(undefined), "famous");
assert.equal(resolveCategoryId("removed-category"), "famous");
assert.equal(validateEvent("createRoom", { name: "Host" }).categoryId, "famous");
assert.equal(validateEvent("createRoom", { name: "Host", categoryId: "random" }).categoryId, "random");
assert.equal(validateEvent("restartGame", { roomCode: "ABCD", categoryId: "animals" }).categoryId, "animals");
assert.equal(validateEvent("restartGame", { roomCode: "ABCD" }).categoryId, undefined);
assert.throws(
  () => validateEvent("restartGame", { roomCode: "ABCD", categoryId: "unknown" }),
  /INVALID_CATEGORY/,
);
assert.throws(
  () => validateEvent("createRoom", { name: "Host", categoryId: "removed-category" }),
  /INVALID_CATEGORY/,
);

console.log("PASS categorías, sorteo, privacidad del catálogo y validación de creación");
