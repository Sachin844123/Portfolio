import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { publicContent } from "@/lib/repository";
import { failure, HttpError } from "@/lib/security";
import { recordMetric } from "@/lib/analytics";

export async function GET() {
  try {
    const resume = (await publicContent()).resume[0];
    if (!resume?.pdfUrl || !resume.privacyReviewed)
      throw new HttpError(404, "The public résumé is unavailable.");
    await recordMetric("resume").catch(() => {});
    if (resume.pdfUrl.startsWith("https://"))
      return Response.redirect(resume.pdfUrl, 307);
    if (!/^\/resume\/[a-zA-Z0-9_-]+\.pdf$/.test(resume.pdfUrl))
      throw new HttpError(404, "The public résumé is unavailable.");
    const buffer = await readFile(
      join(process.cwd(), "public", resume.pdfUrl.slice(1)),
    );
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="Sachin-Singh-Resume.pdf"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return failure(error);
  }
}
