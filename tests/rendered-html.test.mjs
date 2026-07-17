import assert from "node:assert/strict";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request("http://localhost/", { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
}

test("server-renders the reference-expression learning room", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>지시어 관제실 \| 앞뒤 내용 탐험 활동<\/title>/);
  assert.match(html, /가리키는 말의 앞뒤 내용을 보고 뜻을 분명하게 하는 초등 활동/);
  assert.match(html, /지시어 관제실/);
  assert.match(html, /앞뒤 내용에서 가리키는 것을 찾아 뜻을 분명하게 해요/);
  assert.match(html, /활동 방법/);
  assert.match(html, /활동 시작하기/);
  assert.match(html, /새로고침하면 처음부터 시작해요/);
  assert.doesNotMatch(html, /react-loading-skeleton|Your site is taking shape|Building your site/);
});
