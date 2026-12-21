import assert from "node:assert/strict";
import test from "node:test";
import { calculateStoreRating } from "../src/db/product-ratings.ts";

test("store rating weights individual reviews more when the product sells more", () => {
  const result = calculateStoreRating([
    { id: 1, soldCount: 100 },
    { id: 2, soldCount: 300 },
    { id: 3, soldCount: 900 },
  ], new Map([
    [1, { count: 2, points: 9, demoCount: 1 }],
    [2, { count: 1, points: 3 }],
  ]));

  assert.deepEqual(result, {
    rating: (9 * 1.5 + 3 * 1.75) / (2 * 1.5 + 1.75),
    reviewCount: 3,
    demoReviewCount: 1,
    soldCount: 1300,
  });
});

test("a store with sales and no reviews has no score", () => {
  assert.deepEqual(calculateStoreRating([{ id: 1, soldCount: 30 }], new Map()), {
    rating: null,
    reviewCount: 0,
    demoReviewCount: 0,
    soldCount: 30,
  });
});

test("reviews on products with no recorded sales still affect the score", () => {
  const result = calculateStoreRating([{ id: 1, soldCount: 0 }],
    new Map([[1, { count: 2, points: 7, demoCount: 2 }]]));
  assert.equal(result.rating, 3.5);
});
