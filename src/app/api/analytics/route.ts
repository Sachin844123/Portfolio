import { z } from "zod";
import { analyticsKeys, recordMetric } from "@/lib/analytics";
import { publicContent } from "@/lib/repository";
import {
  failure,
  HttpError,
  jsonBody,
  requestKey,
  response,
  sameOrigin,
  throttle,
} from "@/lib/security";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const input = z
      .strictObject({ key: z.enum(analyticsKeys) })
      .safeParse(await jsonBody(request, 500));
    if (!input.success) throw new HttpError(400, "Unknown metric.");
    if (!(await publicContent()).settings[0]?.analyticsEnabled)
      return response({ ok: true });
    await throttle("analytics-network", requestKey(request), 100, 600_000);
    await recordMetric(input.data.key);
    return response({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
