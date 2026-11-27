import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { contactSchema, urlSchema, validateRecord } from "../src/lib/schema.ts";
import { csvCell } from "../src/lib/csv.ts";
import { ready, type Task } from "../src/features/swarm/registry.ts";

describe("record privacy and publication", () => {
  it("rejects executable asset URLs, traversal and embedded credentials", () => {
    for (const url of [
      "javascript:alert(1)",
      "http://example.com",
      "/resume/../draft.pdf",
      "https://name:password@example.com",
    ])
      assert.equal(urlSchema.safeParse(url).success, false);
    assert.equal(urlSchema.safeParse("/resume/example.pdf").success, true);
  });
  it("keeps a file-bearing draft private until publication fields and review are supplied", () => {
    const record = {
      title: "Test record",
      issuer: "Test fixture",
      pdfUrl: "/certificates/test.pdf",
      certificateType: "participation",
    };
    assert.equal(validateRecord("certificates", record).success, true);
    assert.equal(
      validateRecord("certificates", {
        ...record,
        publicationStatus: "published",
      }).success,
      false,
    );
    assert.equal(
      validateRecord("certificates", {
        ...record,
        publicationStatus: "published",
        privacyReviewed: true,
      }).success,
      true,
    );
  });
  it("rejects mass assignment and mismatched collection fields", () => {
    assert.equal(
      validateRecord("projects", { title: "Test", createdAt: 5 }).success,
      false,
    );
    assert.equal(
      validateRecord("projects", { title: "Test", rank: 1 }).success,
      false,
    );
  });
  it("requires an explicit privacy acknowledgment and rejects unexpected fields", () => {
    const data = {
      name: "Test Person",
      email: "person@example.test",
      category: "General inquiry",
      subject: "Test inquiry",
      message: "This is an integration test message.",
      privacy: true,
      requestId: "a554e32e-9420-4163-9597-4aae17d91791",
    };
    assert.equal(contactSchema.safeParse(data).success, true);
    assert.equal(
      contactSchema.safeParse({ ...data, privacy: false }).success,
      false,
    );
    assert.equal(
      contactSchema.safeParse({ ...data, read: true }).success,
      false,
    );
  });
});
it("neutralizes CSV formulas and quotes multiline values", () => {
  assert.equal(csvCell(" =1+1"), '"\' =1+1"');
  assert.equal(csvCell('name "quoted"'), '"name ""quoted"""');
  assert.equal(csvCell("\n@value"), '"\'\n@value"');
});
it("waits for live master records and tolerates removed dependencies", () => {
  const target = { dependencies: ["container", "master"] } as Task;
  const tasks = new Map<string, Task>([
    ["master", { state: "running" } as Task],
  ]);
  assert.equal(ready(target, tasks), false);
  tasks.get("master")!.state = "done";
  assert.equal(ready(target, tasks), true);
});
