import { events } from "../.test-dist/lib/content.js";
import { validateEvent } from "../.test-dist/lib/domain.js";

const errors = events.flatMap((event) => validateEvent(event).map((message) => `${event.id}: ${message}`));
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`콘텐츠 검증 완료: ${events.length}개 사건`);
