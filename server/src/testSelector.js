import { selectCacheCandidate } from "./cacheSelector.js";

const threshold = 0.80;

// Test 1: Candidate above threshold
const test1 = [
    { question: "Refund status?", similarity: 0.92 }
];

// Test 2: Candidate below threshold
const test2 = [
    { question: "Refund policy?", similarity: 0.65 }
];

// Test 3: Empty candidates
const test3 = [];

// Test 4: Multiple candidates
const test4 = [
    { question: "Refund policy?", similarity: 0.65 },
    { question: "Refund status?", similarity: 0.91 },
    { question: "Request a refund?", similarity: 0.72 }
];

console.log("Test 1:", selectCacheCandidate(test1, threshold));
console.log("Test 2:", selectCacheCandidate(test2, threshold));
console.log("Test 3:", selectCacheCandidate(test3, threshold));
console.log("Test 4:", selectCacheCandidate(test4, threshold));